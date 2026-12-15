import "./28-smoke-test.js"; // keeps the original load order
import { TFRLoadRelics, TFRNotifyWarn, TFRT, TFR_MODULE_ID } from "./00-core.js";
import { TFRDisplayStage, TFRRelicStageImage, TFRSealTrueNameText, TFRSheetHtmlElement, TFRStageLabel } from "./01-stages-and-text.js";
import { TFRGetWorldState, TFRStageFromAffinity } from "./06-relic-state.js";
import { TFREscapeHtml } from "./08-affinity-events.js";

// The bearer's journal: what a player may know about the relic they carry.
//
// Everything else the module shows about a relic's inner life is on the GM dashboard. The journal
// is the player's side of it: how the relic regards them, the dreams it has sent, the memories it
// has shared and the deeds it approved or condemned. TFRBearerJournalData decides what is in it,
// and it is the only place that does: it never includes hidden requirements, GM notes, the lore's
// origin and hidden sorrow, dreams not sent, memories not unlocked, timeline entries the GM did not
// share, or the true name before the Final Form.
//
// Note for GMs who need real secrecy: relic progress is a world setting and the relic texts ship
// with the module, so a player who opens the browser console can read them. The journal controls
// what the interface shows, not what a determined player can dig out.

const THRESHOLDS = [["awakened", 300], ["exalted", 750], ["final form", 1000]];

/**
 * The journal of one relic as plain data.
 * `state` is the relic's saved progress; `options` are the world's journal settings.
 */
export function TFRBearerJournalData(relic, state = {}, { showAffinity = false, showDeeds = true } = {}) {
  const value = Math.min(1000, Math.max(0, Number(state?.value) || 0));
  const stage = TFRStageFromAffinity(value);
  const unlocked = !!state?.signatureUnlocked && value >= 1000;
  const seal = text => TFRSealTrueNameText(relic, text, unlocked);

  const moods = Array.isArray(relic?.moodMap) ? relic.moodMap : [];
  const mood = moods.find(entry => Number(entry.min) <= value && Number(entry.max) >= value) || null;

  const timeline = Array.isArray(state?.timeline) ? state.timeline : [];
  const deeds = timeline.filter(entry => entry?.shared && entry.deed);
  const lastDeed = deeds.at(-1);
  const quotes = relic?.quotes || {};
  const pool = unlocked ? quotes.signature : !lastDeed ? quotes.neutral : Number(lastDeed.delta) > 0 ? quotes.positive : quotes.negative;
  const voice = Array.isArray(pool) && pool.length ? pool[timeline.length % pool.length] : "";

  const next = THRESHOLDS.find(([, threshold]) => value < threshold);
  return {
    relicId: relic.id,
    name: relic.name,
    form: TFRDisplayStage(stage, unlocked),
    image: TFRRelicStageImage(relic, stage, unlocked),
    trueName: unlocked ? relic.trueName?.full || "" : "",
    mood: mood ? { name: seal(mood.mood), description: seal(mood.description) } : null,
    voice: seal(voice),
    affinity: showAffinity ? { value, next: next ? { form: next[0], at: next[1] } : null } : null,
    dreams: (relic.dreams || [])
      .filter(dream => state?.dreamsSent?.[dream.id])
      .map(dream => ({ title: seal(dream.title), text: seal(dream.text), time: Number(state.dreamsSent[dream.id]) || 0 }))
      .sort((a, b) => a.time - b.time),
    memories: (relic.memories || [])
      .filter(memory => state?.memoriesUnlocked?.[memory.id])
      .map(memory => ({ title: seal(memory.title), text: seal(memory.text) })),
    deeds: showDeeds
      ? deeds.slice(-8).reverse().map(entry => ({
        label: seal(entry.deed),
        approved: Number(entry.delta) > 0,
        time: Number(entry.time) || 0,
        ...(showAffinity ? { delta: Number(entry.delta) || 0 } : {})
      }))
      : []
  };
}

/** The journal as HTML. `preview` adds a line telling the GM this is the bearer's view. */
export function TFRBearerJournalHtml(data, { preview = false } = {}) {
  const e = TFREscapeHtml;
  const form = name => e(TFRStageLabel(name)).replace(/(^|\s)\S/g, letter => letter.toUpperCase());
  const section = (title, body) => `<h3>${title}</h3>${body}`;
  const empty = text => `<p class="tfr-journal-empty"><em>${text}</em></p>`;
  const parts = [];

  if (preview) parts.push(`<p class="hint">${TFRT("This is what the bearer sees. Hidden requirements, your notes and anything not yet revealed are not part of it.")}</p>`);
  parts.push(`
    <div class="tfr-journal-header">
      <img src="${e(data.image)}" alt="" width="96" height="96">
      <div>
        <h2>${e(data.name)}</h2>
        <p><strong>${TFRT("Form:")}</strong> ${form(data.form)}</p>
        <p><strong>${TFRT("True Name:")}</strong> ${data.trueName ? e(data.trueName) : "???"}</p>
        ${data.affinity ? `<p><strong>${TFRT("Affinity:")}</strong> ${data.affinity.value} / 1000${data.affinity.next ? ` — ${TFRT("{form} at {value}", { form: form(data.affinity.next.form), value: data.affinity.next.at })}` : ""}</p>` : ""}
      </div>
    </div>`);

  parts.push(section(TFRT("How It Regards You"), data.mood
    ? `<p><strong>${e(data.mood.name)}.</strong> ${e(data.mood.description)}</p>${data.voice ? `<blockquote>${e(data.voice)}</blockquote>` : ""}`
    : empty(TFRT("The relic gives no sign."))));

  parts.push(section(TFRT("Dreams"), data.dreams.length
    ? data.dreams.map(dream => `<p><strong>${e(dream.title)}.</strong> ${e(dream.text)}</p>`).join("")
    : empty(TFRT("It has sent you no dreams yet."))));

  parts.push(section(TFRT("Memories"), data.memories.length
    ? data.memories.map(memory => `<p><strong>${e(memory.title)}.</strong> ${e(memory.text)}</p>`).join("")
    : empty(TFRT("It has shared no memories yet."))));

  if (data.deeds.length) {
    parts.push(section(TFRT("What It Remembers of You"), `<ul>${data.deeds.map(deed => {
      const verdict = deed.approved ? TFRT("It approved.") : TFRT("It did not approve.");
      const delta = deed.delta === undefined ? "" : ` (${deed.delta > 0 ? "+" : ""}${deed.delta})`;
      return `<li>${e(deed.label)}. <em>${verdict}</em>${delta}</li>`;
    }).join("")}</ul>`));
  }
  return `<div class="tfr-bearer-journal">${parts.join("")}</div>`;
}

const setting = (key, fallback) => {
  try { return game.settings.get(TFR_MODULE_ID, key); } catch (error) { return fallback; }
};

/** The relic ids of the relic items on actors this user owns. */
export function TFROwnedRelicIds(user = game.user) {
  const ids = new Set();
  for (const actor of game.actors?.contents || []) {
    if (!actor.testUserPermission?.(user, "OWNER")) continue;
    for (const item of actor.items?.contents || []) {
      const relicId = item.getFlag?.(TFR_MODULE_ID, "relicId");
      if (relicId) ids.add(relicId);
    }
  }
  return [...ids];
}

/**
 * Opens the journal. `target` is a relic item, a relic id, or nothing (the user's own relic).
 * Players can only open the journal of a relic on a character they own; a GM can open any, and
 * sees it exactly as the bearer does.
 */
export async function TFROpenBearerJournal(target = null) {
  const isGM = !!game.user?.isGM;
  if (!isGM && !setting("playerJournal", true)) return TFRNotifyWarn(TFRT("The First Relics: the relic journal is switched off in this world."));

  const owned = TFROwnedRelicIds();
  let relicId = typeof target === "string" ? target : target?.getFlag?.(TFR_MODULE_ID, "relicId") || null;
  if (!relicId) relicId = isGM ? null : owned[0] || null;
  if (!relicId) return TFRNotifyWarn(isGM ? TFRT("The First Relics: choose a relic to preview its journal.") : TFRT("The First Relics: you do not carry a relic."));
  if (!isGM && !owned.includes(relicId)) return TFRNotifyWarn(TFRT("The First Relics: that relic is not yours."));

  const relic = (await TFRLoadRelics()).find(candidate => candidate.id === relicId);
  if (!relic) return TFRNotifyWarn(TFRT("The First Relics: Relic not found: {relicId}", { relicId }));

  const data = TFRBearerJournalData(relic, TFRGetWorldState()[relicId] || {}, {
    showAffinity: !!setting("playerJournalAffinity", false),
    showDeeds: !!setting("playerJournalDeeds", true)
  });
  const dialog = new foundry.applications.api.DialogV2({
    classes: ["tfr-dialog", "tfr-bearer-journal-window"],
    window: { title: TFRT("{relicName} — Relic Journal", { relicName: relic.name }), resizable: true },
    position: { width: 520 },
    content: TFRBearerJournalHtml(data, { preview: isGM }),
    buttons: [{ action: "close", label: TFRT("Close"), default: true }]
  });
  await dialog.render({ force: true });
  return dialog;
}

/** Adds an "open journal" button above a relic item's description on its sheet. */
function TFRAddJournalButton(app, html) {
  const item = app?.document || app?.item || app?.object;
  if (!item?.getFlag?.(TFR_MODULE_ID, "relicId") || item.parent?.documentName !== "Actor") return;
  if (!game.user?.isGM && (!setting("playerJournal", true) || !item.isOwner)) return;
  const element = TFRSheetHtmlElement(html);
  const description = element?.querySelector?.(".first-relics-item-description");
  if (!description || description.querySelector(".tfr-open-journal")) return;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "tfr-open-journal";
  button.innerHTML = `<i class="fa-solid fa-book-open"></i> ${TFRT("Relic Journal")}`;
  button.addEventListener("click", event => {
    event.preventDefault();
    TFROpenBearerJournal(item);
  });
  description.prepend(button);
}

/** A scene control tool for players who carry a relic. */
function TFRAddJournalTool(controls) {
  if (game.user?.isGM || !setting("playerJournal", true) || !TFROwnedRelicIds().length) return;
  const tool = {
    name: "the-first-relics-journal",
    title: TFRT("Relic Journal"),
    icon: "fa-solid fa-book-open",
    button: true,
    visible: true,
    onChange: () => TFROpenBearerJournal()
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

Hooks.on("getSceneControlButtons", TFRAddJournalTool);
Hooks.once("ready", () => {
  Hooks.on("renderItemSheet", TFRAddJournalButton);
  Hooks.on("renderItemSheet5e", TFRAddJournalButton);
  if (globalThis.FirstRelics) globalThis.FirstRelics.openJournal = TFROpenBearerJournal;
});
