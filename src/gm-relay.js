// With more than one GM connected, relic progress has a single writer: the active GM. Another GM's
// client sends its change there and waits for the result, so two GMs awarding at the same moment
// cannot overwrite each other, and an item is rebuilt by one client only.
// No imports: this file is loaded from the middle of the module chain and must not create a cycle.
const TFR_SOCKET = "module.the-first-relics";
const TFR_GM_OPS = new Map();
const TFR_PENDING = new Map();
const TFR_RELAY_TIMEOUT = 30000;
// A request older than this is refused instead of carried out. It is shorter than the time the
// asking GM waits, so a change they were told had failed can never be applied late, for example
// when the active GM's tab was frozen and wakes up again.
const TFR_RELAY_MAX_AGE = 25000;
// The server's clock, which every client shares; two computers' own clocks may differ.
const TFRRelayNow = () => Number(game.time?.serverTime) || Date.now();

/** Registers an operation that must run on the active GM's client. Arguments and result are plain data. */
export function TFRRegisterGMOp(name, fn) {
  TFR_GM_OPS.set(name, fn);
}

/** True when this client is a GM but another GM's client is the active one. */
export function TFRShouldRelay() {
  const active = game.users?.activeGM;
  return !!(game.user?.isGM && active && active.isSelf === false && game.socket);
}

/** Runs a registered operation here when this client is the active GM, otherwise on the active GM. */
export function TFRRunOnActiveGM(name, args = []) {
  const fn = TFR_GM_OPS.get(name);
  if (!fn) throw new Error(`The First Relics | Unknown GM operation: ${name}`);
  if (!TFRShouldRelay()) return fn(...args);
  const id = foundry.utils.randomID();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      TFR_PENDING.delete(id);
      reject(new Error("The First Relics | The active GM's client did not answer. Nothing was changed; try again."));
    }, TFR_RELAY_TIMEOUT);
    TFR_PENDING.set(id, { resolve, reject, timer });
    game.socket.emit(TFR_SOCKET, { type: "request", id, name, args, sent: TFRRelayNow(), to: game.users.activeGM.id, from: game.user.id });
  });
}

/** Handles one socket message. Exported for the tests; `emit` sends the answer. */
export async function TFRHandleRelayMessage(message, senderId, emit) {
  if (!message || message.to !== game.user?.id) return;
  if (message.type === "response") {
    const waiting = TFR_PENDING.get(message.id);
    if (!waiting) return;
    TFR_PENDING.delete(message.id);
    clearTimeout(waiting.timer);
    if (message.error) waiting.reject(new Error(message.error)); else waiting.resolve(message.result ?? null);
    return;
  }
  if (message.type !== "request") return;
  const sender = game.users?.get(senderId ?? message.from);
  const fn = TFR_GM_OPS.get(message.name);
  let result = null;
  let error = null;
  if (!sender?.isGM) error = "The First Relics | Only a GM can change relic progress.";
  else if (!fn) error = `The First Relics | Unknown GM operation: ${message.name}`;
  else if (!(TFRRelayNow() - Number(message.sent) <= TFR_RELAY_MAX_AGE)) error = "The First Relics | The active GM's client answered too late. Nothing was changed; try again.";
  else {
    try {
      result = await fn(...(Array.isArray(message.args) ? message.args : []));
    } catch (caught) {
      console.error("The First Relics | A change sent by another GM failed.", caught);
      error = String(caught?.message || caught);
    }
  }
  let plain = null;
  try { plain = result === undefined ? null : JSON.parse(JSON.stringify(result)); } catch { plain = null; }
  emit({ type: "response", id: message.id, to: sender?.id ?? message.from, result: plain, error });
}

export function TFRListenForGMOps() {
  game.socket?.on(TFR_SOCKET, (message, senderId) => TFRHandleRelayMessage(message, senderId, answer => game.socket.emit(TFR_SOCKET, answer)));
}
