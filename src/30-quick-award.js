import "./29-bearer-journal.js"; // keeps the original load order
import { TFRLoadRelics, TFRNotifyInfo, TFRNotifyWarn, TFRT, TFR_MODULE_ID } from "./00-core.js";
import { TFRSealTrueNameText } from "./01-stages-and-text.js";
import {
  TFRAdjustRelicAffinity,
  TFRFindAllRelicItemCopies,
  TFRGetWorldState,
  TFRListProgressBackups,
  TFRRestoreProgressBackup
} from "./06-relic-state.js";
import { TFREscapeHtml } from "./08-affinity-events.js";

// The GM's in-session workflow: award an affinity event in a few clicks, take it back, let the
// relic say a word to its bearer, and see what happened this session.
//
// The dashboard stays the place for everything else. This part only reads and changes Affinity
// through TFRAdjustRelicAffinity, so form-change confirmation, backups and the journal's deeds
// all behave as they do from the dashboard.

const setting = (key, fallback) => {
  try { return game.settings.get(TFR_MODULE_ID, key); } catch (error) { return fallback; }
};

/** Events whose label or category contains every word of the query, in the relic's own order. */
export function TFRFilterAffinityEvents(events, query = "") {
  const words = String(query).toLowerCase().split(/\s+/).filter(Boolean);
  return (events || []).filter(event => {
    const text = `${event.label} ${event.category}`.toLowerCase();
    return words.every(word => text.includes(word));
  });
}

/**
 * The line a relic says after a deed: one of its approving or disapproving quotes, chosen by
 * `seed` so the same award always gives the same line. Empty when the relic has none.
 */
export function TFRPickVoiceLine(relic, delta, seed = 0, signatureUnlocked = false) {
  const pool = Number(delta) > 0 ? relic?.quotes?.positive : Number(delta) < 0 ? relic?.quotes?.negative : relic?.quotes?.neutral;
  if (!Array.isArray(pool) || !pool.length) return "";
  return TFRSealTrueNameText(relic, pool[Math.abs(Math.trunc(Number(seed) || 0)) % pool.length], signatureUnlocked);
}

/** True when a relic that last spoke at `last` may speak again at `now` (times in milliseconds). */
export function TFRVoiceCooldownOver(last, now, minutes) {
  return !last || now - last >= Math.max(0, Number(minutes) || 0) * 60000;
}

/**
 * What happened to every relic since `since` (a timestamp): Affinity before and after, deeds,
 * manual edits, narrative entries and form changes. Relics with nothing to report are left out.
 */
export function TFRBuildSessionSummary(relics, worldState, since) {
  const rows = [];
  for (const relic of relics) {
    const timeline = Array.isArray(worldState?.[relic.id]?.timeline) ? worldState[relic.id].timeline : [];
    const recent = timeline.filter(entry => Number(entry?.time) >= since);
    if (!recent.length) continue;
    const before = timeline.filter(entry => Number(entry?.time) < since).at(-1);
    const first = recent[0];
    const start = before ? Number(before.value) || 0 : first.deed ? (Number(first.value) || 0) - (Number(first.delta) || 0) : 0;
    const row = { relicId: relic.id, name: relic.name, from: start, to: Number(worldState[relic.id].value) || 0, deeds: [], manual: [], narrative: [], forms: [] };
    for (const entry of recent) {
      const reason = String(entry.reason || "");
      const form = reason.match(/stage (\w+) → (\w+)/);
      if (form && form[1] !== form[2]) row.forms.push(`${form[1]} → ${form[2]}`);
      if (entry.deed) row.deeds.push({ label: entry.deed, delta: Number(entry.delta) || 0, shared: !!entry.shared });
      else if (entry.type) row.narrative.push(reason);
      else if (reason) row.manual.push(reason.replace(/; stage \w+ → \w+$/, ""));
    }
    rows.push(row);
  }
  return rows;
}

/** The session summary as HTML for a dialog or a chat message. */
export function TFRSessionSummaryHtml(rows) {
  const e = TFREscapeHtml;
  if (!rows.length) return `<p><em>${TFRT("No relic changed in this period.")}</em></p>`;
  return rows.map(row => {
    const change = row.to - row.from;
    const lines = [
      ...row.deeds.map(deed => `<li>${deed.delta > 0 ? "+" : ""}${deed.delta} ${e(deed.label)}${deed.shared ? "" : ` <em>(${TFRT("not in the journal")})</em>`}</li>`),
      ...row.manual.map(reason => `<li><em>${TFRT("Manual:")}</em> ${e(reason)}</li>`),
      ...row.narrative.map(reason => `<li>${e(reason)}</li>`),
      ...row.forms.map(form => `<li><strong>${TFRT("Form:")}</strong> ${e(form)}</li>`)
    ];
    return `<h3>${e(row.name)}: ${row.from} → ${row.to} (${change >= 0 ? "+" : ""}${change})</h3><ul>${lines.join("")}</ul>`;
  }).join("");
}

/** Shows what changed in the last `hours` hours (12 by default) and returns the rows. */
export async function TFROpenSessionSummary(hours = 12) {
  if (!game.user?.isGM) return TFRNotifyWarn(TFRT("The First Relics: GM only."));
  const since = Date.now() - Math.max(0, Number(hours) || 12) * 3600000;
  const rows = TFRBuildSessionSummary(await TFRLoadRelics(), TFRGetWorldState(), since);
  const html = TFRSessionSummaryHtml(rows);
  console.table(rows.map(row => ({ relic: row.name, from: row.from, to: row.to, deeds: row.deeds.length, manual: row.manual.length, forms: row.forms.join(", ") })));
  await foundry.applications.api.DialogV2.wait({
    classes: ["tfr-dialog"],
    window: { title: TFRT("Relic Session Summary — last {hours} hours", { hours }) },
    position: { width: 560 },
    content: `<div class="tfr-session-summary">${html}</div>`,
    buttons: [
      {
        action: "chat",
        label: TFRT("Whisper to GM chat"),
        callback: () => { ChatMessage.create({ content: `<div class="first-relics-note"><h2>${TFRT("Relic Session Summary")}</h2>${html}</div>`, whisper: ChatMessage.getWhisperRecipients("GM") }); }
      },
      { action: "close", label: TFRT("Close"), default: true }
    ],
    rejectClose: false
  });
  return rows;
}

const TFR_LAST_VOICE = new Map();

/** Whispers one of the relic's lines to the players who carry it (and the GMs). Returns the line, or "". */
export async function TFRSpeakRelicLine(relic, delta, { force = false } = {}) {
  const now = Date.now();
  if (!force && !TFRVoiceCooldownOver(TFR_LAST_VOICE.get(relic.id), now, setting("voiceLineCooldown", 10))) return "";
  const state = TFRGetWorldState()[relic.id] || {};
  const line = TFRPickVoiceLine(relic, delta, (state.timeline || []).length, !!state.signatureUnlocked);
  if (!line) return "";
  const bearers = TFRFindAllRelicItemCopies(relic).map(item => item.parent).filter(parent => parent?.documentName === "Actor");
  const players = game.users.filter(user => !user.isGM && bearers.some(actor => actor.testUserPermission(user, "OWNER")));
  if (!players.length) return "";
  TFR_LAST_VOICE.set(relic.id, now);
  await ChatMessage.create({
    speaker: { alias: relic.name },
    content: `<div class="first-relics-note tfr-voice-line"><p><em>${TFREscapeHtml(line)}</em></p></div>`,
    whisper: [...players.map(user => user.id), ...game.users.filter(user => user.isGM).map(user => user.id)],
    flags: { [TFR_MODULE_ID]: { voiceLine: true, relicId: relic.id } }
  });
  return line;
}

/** The relics carried by the selected tokens' actors, or by any character when nothing is selected. */
function TFRAwardCandidates(relics) {
  const carried = actor => (actor?.items?.contents || []).map(item => item.getFlag?.(TFR_MODULE_ID, "relicId")).filter(Boolean);
  const selected = (canvas?.tokens?.controlled || []).flatMap(token => carried(token.actor));
  const everyone = (game.actors?.contents || []).filter(actor => actor.type === "character" && actor.hasPlayerOwner).flatMap(carried);
  const ids = selected.length ? selected : everyone;
  const ordered = [...new Set(ids)].map(id => relics.find(relic => relic.id === id)).filter(Boolean);
  return { fromSelection: selected.length > 0, relics: ordered.length ? ordered : relics };
}

/** Awards an affinity event (or a custom amount) and lets the relic speak if asked. Returns the new progress. */
export async function TFRQuickAward(relicId, { eventId = null, delta = null, note = "", share = null, speak = null } = {}) {
  if (!game.user?.isGM) return TFRNotifyWarn(TFRT("The First Relics: GM only."));
  const relic = (await TFRLoadRelics()).find(candidate => candidate.id === relicId);
  if (!relic) return TFRNotifyWarn(TFRT("The First Relics: Relic not found: {relicId}", { relicId }));
  const event = eventId ? (relic.affinityEvents || []).find(candidate => candidate.id === eventId) : null;
  if (eventId && !event) return TFRNotifyWarn(TFRT("The First Relics: Event not found: {eventId}", { eventId }));
  const amount = event ? Number(event.delta) : Number(delta);
  if (!Number.isFinite(amount) || !amount) return TFRNotifyWarn(TFRT("The First Relics: enter an amount other than 0."));

  const sign = amount > 0 ? "+" : "";
  const reason = event
    ? `${sign}${amount} [${event.category}] ${event.label}${note ? ` — ${note}` : ""}`
    : `${sign}${amount} ${note || "Quick award"}`;
  const shared = share ?? !!setting("playerJournalDeeds", true);
  // A custom amount becomes a deed only when the GM wrote what it was for.
  const deed = event ? { label: event.label, delta: amount, shared } : note ? { label: note, delta: amount, shared } : null;
  const data = await TFRAdjustRelicAffinity(relicId, amount, reason, { deed });
  if (!data) return null;
  TFRNotifyInfo(TFRT("{relicName}: {amount} Affinity, now {value}.", { relicName: relic.name, amount: `${sign}${amount}`, value: data.value }));
  if (speak ?? !!setting("voiceLines", false)) await TFRSpeakRelicLine(relic, amount);
  return data;
}

/** Takes back the newest Affinity change (running it again puts the change back). */
export async function TFRUndoLastAward() {
  if (!game.user?.isGM) return TFRNotifyWarn(TFRT("The First Relics: GM only."));
  const [last] = TFRListProgressBackups();
  if (!last) return TFRNotifyWarn(TFRT("The First Relics: there is no Affinity change to undo."));
  return TFRRestoreProgressBackup(0);
}

/** Opens the quick award window for the selected token's relic (or any carried relic). */
export async function TFROpenQuickAward() {
  if (!game.user?.isGM) return TFRNotifyWarn(TFRT("The First Relics: GM only."));
  const all = await TFRLoadRelics();
  const { relics, fromSelection } = TFRAwardCandidates(all);
  const e = TFREscapeHtml;
  const state = TFRGetWorldState();
  const eventRows = relic => (relic.affinityEvents || []).map(event => `
    <button type="button" class="tfr-quick-event ${event.delta > 0 ? "tfr-up" : "tfr-down"}" data-event-id="${e(event.id)}" data-search="${e(`${event.label} ${event.category}`.toLowerCase())}">
      <span class="tfr-quick-delta">${event.delta > 0 ? "+" : ""}${event.delta}</span>
      <span class="tfr-quick-label">${e(event.label)}</span>
      <span class="tfr-quick-category">${e(event.category)}</span>
    </button>`).join("");
  const content = `
    <div class="tfr-quick-award">
      <div class="form-group">
        <label>${TFRT("Relic")}</label>
        <select name="relic">${relics.map(relic => `<option value="${e(relic.id)}">${e(relic.name)} — ${Number(state[relic.id]?.value) || 0}</option>`).join("")}</select>
      </div>
      <p class="hint">${fromSelection ? TFRT("Relics carried by the selected token.") : TFRT("No token with a relic is selected; showing relics carried by player characters.")}</p>
      <input type="search" name="filter" placeholder="${TFRT("Filter events…")}" autocomplete="off">
      <div class="tfr-quick-events"></div>
      <div class="tfr-quick-custom">
        <input type="number" name="amount" placeholder="${TFRT("±Affinity")}" step="1">
        <input type="text" name="note" placeholder="${TFRT("What for? (optional)")}">
        <button type="button" data-action-custom>${TFRT("Award")}</button>
      </div>
      <label class="checkbox"><input type="checkbox" name="share" ${setting("playerJournalDeeds", true) ? "checked" : ""}> ${TFRT("Show this deed in the bearer's journal")}</label>
      <label class="checkbox"><input type="checkbox" name="speak" ${setting("voiceLines", false) ? "checked" : ""}> ${TFRT("The relic whispers a line to its bearer")}</label>
    </div>`;

  const dialog = new foundry.applications.api.DialogV2({
    classes: ["tfr-dialog", "tfr-quick-award-window"],
    window: { title: TFRT("Quick Affinity Award"), resizable: true },
    position: { width: 520 },
    form: { closeOnSubmit: false },
    content,
    buttons: [
      { action: "undo", label: TFRT("Undo last change"), callback: async () => { await TFRUndoLastAward(); refresh(); } },
      { action: "summary", label: TFRT("Session summary"), callback: () => { TFROpenSessionSummary(); } },
      { action: "close", label: TFRT("Close"), callback: (event, button, app) => app.close() }
    ]
  });
  await dialog.render({ force: true });
  const root = dialog.element;
  const field = name => root.querySelector(`[name="${name}"]`);
  const list = root.querySelector(".tfr-quick-events");
  const selected = () => relics.find(relic => relic.id === field("relic").value) || relics[0];
  const options = () => ({ share: field("share").checked, speak: field("speak").checked });

  function refresh() {
    const fresh = TFRGetWorldState();
    for (const option of field("relic").options) {
      const relic = relics.find(candidate => candidate.id === option.value);
      option.textContent = `${relic.name} — ${Number(fresh[relic.id]?.value) || 0}`;
    }
  }
  function applyFilter() {
    const words = field("filter").value.toLowerCase().split(/\s+/).filter(Boolean);
    for (const button of list.querySelectorAll(".tfr-quick-event")) {
      button.hidden = !words.every(word => button.dataset.search.includes(word));
    }
  }
  function showEvents() {
    list.innerHTML = eventRows(selected());
    applyFilter();
  }

  field("relic").addEventListener("change", showEvents);
  field("filter").addEventListener("input", applyFilter);
  list.addEventListener("click", async event => {
    const button = event.target.closest(".tfr-quick-event");
    if (!button) return;
    await TFRQuickAward(selected().id, { eventId: button.dataset.eventId, ...options() });
    refresh();
  });
  root.querySelector("[data-action-custom]").addEventListener("click", async () => {
    await TFRQuickAward(selected().id, { delta: Number(field("amount").value), note: field("note").value.trim(), ...options() });
    refresh();
  });
  showEvents();
  field("filter").focus();
  return dialog;
}

function TFRAddQuickAwardTool(controls) {
  if (!game.user?.isGM) return;
  const tool = {
    name: "the-first-relics-quick-award",
    title: TFRT("Quick Affinity Award"),
    icon: "fa-solid fa-bolt",
    button: true,
    visible: true,
    onChange: () => TFROpenQuickAward()
  };
  const tokenControl = Array.isArray(controls)
    ? controls.find(control => control.name === "tokens" || control.name === "token") || controls[0]
    : controls.tokens || controls.token || Object.values(controls)[0];
  if (!tokenControl) return;
  tokenControl.tools = tokenControl.tools || {};
  if (Array.isArray(tokenControl.tools)) {
    if (!tokenControl.tools.some(candidate => candidate.name === tool.name)) tokenControl.tools.push(tool);
  } else {
    tokenControl.tools[tool.name] = tool;
  }
}

Hooks.on("getSceneControlButtons", TFRAddQuickAwardTool);
Hooks.once("init", () => {
  game.keybindings?.register?.(TFR_MODULE_ID, "quickAward", {
    name: "The First Relics: Quick Affinity Award",
    hint: "Opens the quick award window for the selected token's relic. GM only.",
    editable: [{ key: "KeyR", modifiers: ["Alt"] }],
    restricted: true,
    onDown: () => { TFROpenQuickAward(); return true; }
  });
});
Hooks.once("ready", () => {
  if (!globalThis.FirstRelics) return;
  Object.assign(globalThis.FirstRelics, {
    quickAward: TFROpenQuickAward,
    award: TFRQuickAward,
    undoLastAward: TFRUndoLastAward,
    sessionSummary: TFROpenSessionSummary,
    speak: async (relicId, delta = 1) => {
      const relic = (await TFRLoadRelics()).find(candidate => candidate.id === relicId);
      return relic ? TFRSpeakRelicLine(relic, delta, { force: true }) : "";
    }
  });
});
