import "./05-journal.js"; // keeps the original load order
import { TFRRegisterGMOp, TFRRunOnActiveGM, TFRShouldRelay } from "./gm-relay.js";
import {
  TFRInContentLanguage,
  TFRKnownRelicNames,
  TFRLoadRelics,
  TFRNotifyInfo,
  TFRT,
  TFR_CLOAK_ITEM_NAMES,
  TFR_FINAL_FORM_BONUS,
  TFR_FINAL_FORM_CHARGES,
  TFR_MODULE_ID,
  TFR_RELIC_LOCKS,
  TFR_STAGES,
  TFR_STARTUP_SYNC
} from "./00-core.js";
import {
  TFRDisplayStage,
  TFRGetStageData,
  TFRSealTrueNameText,
  TFRTrueNameLeaks
} from "./01-stages-and-text.js";
import { TFRBuildDescription, TFRGetAbilityDefinition } from "./03-activities.js";
import {
  TFRBuildItem,
  TFRHasUniversalRelicBonus,
  TFRRelicBonusEffect,
  TFRRelicItemSignatureUnlocked,
  TFRRelicItemStage,
  TFRUnlockedActivitySlots,
  TFRUpdateRelicItem
} from "./04-items.js";
import { TFRDeleteFeatureItems } from "./22-feature-items.js";
import { TFREscapeHtml } from "./08-affinity-events.js";

export async function TFRInitActorRelicData(actor, relicId) {
  if (!game.user.isGM || !actor) return;
  const existing = actor.getFlag("the-first-relics", `affinity.${relicId}`);
  if (existing) return existing;
  const data = { value: 0, mood: "Watching", stage: "dormant", questCompleted: false, notes: "", timeline: [] };
  await actor.setFlag("the-first-relics", `affinity.${relicId}`, data);
  return data;
}

export async function TFRSetAffinity(actor, relicId, value, reason = "") {
  if (!game.user.isGM || !actor) return;
  const data = await TFRInitActorRelicData(actor, relicId);
  data.value = Math.clamp(Number(value) || 0, 0, 1000);
  if (reason) data.timeline.push({ time: Date.now(), value: data.value, reason });
  await actor.setFlag("the-first-relics", `affinity.${relicId}`, data);
  ui.notifications.info(TFRT("Affinity updated: {actorName} / {relicId} = {dataValue}", { actorName: actor.name, relicId: relicId, dataValue: data.value }));
}

export async function TFRAdjustAffinity(actor, relicId, delta, reason = "") {
  const data = await TFRInitActorRelicData(actor, relicId);
  const value = (data.value || 0) + Number(delta || 0);
  await TFRSetAffinity(actor, relicId, value, reason);
  return TFRSyncStageFromAffinity(actor, relicId, value, reason || "Affinity adjusted");
}

export async function TFRDeleteAll() {
  await TFRDeleteFeatureItems();
  if (!game.user.isGM) return ui.notifications.warn(TFRT("The First Relics: GM only."));
  const itemIds = game.items.filter(i => i.system?.source?.custom === "The First Relics" || i.flags?.["the-first-relics"]?.relicId).map(i => i.id);
  if (itemIds.length) await Item.deleteDocuments(itemIds);
  for (const j of game.journal.filter(j => j.name === "The First Relics - Lore")) await j.delete();
  for (const actor of game.actors) {
    if (actor.getFlag("the-first-relics", "affinity")) await actor.unsetFlag("the-first-relics", "affinity");
  }
  await TFRSetWorldState({});
  ui.notifications.info(TFRT("The First Relics: deleted all relic items, lore journal, actor affinity data, and world relic state."));
}



export function TFRRegisterWorldState() {
  game.settings.register("the-first-relics", "relicState", {
    name: "Relic State",
    scope: "world",
    config: false,
    type: Object,
    default: {}
  });

  // The last relic progress entries replaced by an affinity change, newest first (see TFRBackupRelicProgress).
  game.settings.register("the-first-relics", "relicProgressBackups", {
    name: "Relic Progress Backups",
    scope: "world",
    config: false,
    type: Array,
    default: []
  });

  game.settings.register("the-first-relics", "testLabBackupState", {
    name: "Test Lab Backup State",
    scope: "world",
    config: false,
    type: Object,
    default: null
  });
}

export function TFRGetWorldState() {
  return foundry.utils.deepClone(game.settings.get("the-first-relics", "relicState") || {});
}

export async function TFRSetWorldState(state) {
  return game.settings.set("the-first-relics", "relicState", state || {});
}

/** Relic ids that were renamed: old id -> current id. */
export const TFR_LEGACY_RELIC_IDS = { manacles_unbroken: "girdle_unbroken" };

/** Moves world state, items and lore pages saved under a renamed relic id to the current id. */
export async function TFRMigrateLegacyRelicIds() {
  if (!game.users?.activeGM?.isSelf) return { state: 0, items: 0, pages: 0 };
  const result = { state: 0, items: 0, pages: 0 };

  const state = TFRGetWorldState();
  for (const [oldId, newId] of Object.entries(TFR_LEGACY_RELIC_IDS)) {
    if (!(oldId in state)) continue;
    // Never overwrite state already saved under the new id.
    if (!(newId in state)) state[newId] = state[oldId];
    delete state[oldId];
    result.state += 1;
  }
  if (result.state) await TFRSetWorldState(state);

  const migrateItem = async item => {
    const update = {};
    const newId = TFR_LEGACY_RELIC_IDS[item.flags?.[TFR_MODULE_ID]?.relicId];
    if (newId) update[`flags.${TFR_MODULE_ID}.relicId`] = newId;
    const newIdentifier = TFR_LEGACY_RELIC_IDS[item._source?.system?.identifier];
    if (newIdentifier) update["system.identifier"] = newIdentifier;
    for (const [activityId, activity] of Object.entries(item._source?.system?.activities || {})) {
      const activityRelicId = TFR_LEGACY_RELIC_IDS[activity?.flags?.[TFR_MODULE_ID]?.relicId];
      if (activityRelicId) update[`system.activities.${activityId}.flags.${TFR_MODULE_ID}.relicId`] = activityRelicId;
    }
    if (!Object.keys(update).length) return;
    await item.update(update);
    result.items += 1;
  };
  for (const item of [...game.items, ...game.actors.contents.flatMap(actor => actor.items.contents)]) await migrateItem(item);
  // Unlinked tokens come after their base actors: items they inherit are already migrated by
  // then, so only items the token itself owns are still on an old id.
  const unlinkedTokens = (game.scenes?.contents || []).flatMap(scene => scene.tokens.contents).filter(token => !token.actorLink && token.actor);
  for (const token of unlinkedTokens) {
    for (const item of token.actor.items.contents) await migrateItem(item);
  }

  for (const journal of game.journal) {
    for (const page of journal.pages) {
      const newId = TFR_LEGACY_RELIC_IDS[page.flags?.[TFR_MODULE_ID]?.lorePageId];
      if (!newId) continue;
      await page.update({ [`flags.${TFR_MODULE_ID}.lorePageId`]: newId });
      result.pages += 1;
    }
  }

  if (result.state || result.items || result.pages) {
    console.log(`The First Relics | Migrated renamed relic ids: ${result.state} state record(s), ${result.items} item(s), ${result.pages} lore page(s).`);
  }
  return result;
}

function TFRDefaultRelicState() {
  return {
    value: 0,
    mood: "Watching",
    stage: "dormant",
    refusesAttunement: false,
    signatureUnlocked: false,
    questCompleted: false,
    notes: "",
    timeline: [],
    requirements: {},
    dreamsSent: {},
    memoriesUnlocked: {}
  };
}

export async function TFRGetRelicState(relicId) {
  const state = TFRGetWorldState();
  if (!state[relicId]) {
    // Only a GM can store it; a player's client simply reads the default.
    state[relicId] = TFRDefaultRelicState();
    await TFRSetRelicState(relicId, state[relicId]);
  }
  return state[relicId];
}

/** Stores one relic's progress. Written by the active GM's client; ignored on a player's client. */
export async function TFRSetRelicState(relicId, data) {
  if (game.user && !game.user.isGM) return data;
  await TFRRunOnActiveGM("setRelicState", [relicId, data]);
  return data;
}

TFRRegisterGMOp("setRelicState", async (relicId, data) => {
  const state = TFRGetWorldState();
  state[relicId] = data;
  await TFRSetWorldState(state);
  return true;
});

/** Adds `delta` to a relic's Affinity. The current value is read inside the lock, so two quick awards both count. */
export async function TFRAdjustRelicAffinity(relicId, delta, reason = "", options = {}) {
  return TFRChangeRelicAffinity("adjust", relicId, Number(delta || 0), reason || `Adjusted by ${delta}`, options);
}


/** The players who own an actor carrying the relic. */
export function TFRRelicBearerPlayers(relic) {
  const bearers = TFRFindAllRelicItemCopies(relic).map(item => item.parent).filter(parent => parent?.documentName === "Actor");
  return game.users.filter(user => !user.isGM && bearers.some(actor => actor.testUserPermission(user, "OWNER")));
}

export function TFRFindAllRelicItemCopies(relic) {
  const items = [];
  if (!relic?.id || !relic?.name) return items;
  const matches = item => {
    const relicId = item?.getFlag?.(TFR_MODULE_ID, "relicId") || item?.flags?.[TFR_MODULE_ID]?.relicId;
    if (relicId === relic.id || item?.name === relic.name) return true;
    return relic.id === "cloak_feywilds" && TFR_CLOAK_ITEM_NAMES.has(item?.name);
  };

  items.push(...(game.items?.filter?.(matches) || []));

  for (const actor of game.actors?.contents || []) {
    items.push(...(actor.items?.filter?.(matches) || []));
  }

  // de-duplicate by uuid
  return Array.from(new Map(items.map(i => [i.uuid, i])).values());
}

export function TFRRelicForItem(item, relics) {
  const relicId = item?.getFlag?.(TFR_MODULE_ID, "relicId") || item?.flags?.[TFR_MODULE_ID]?.relicId;
  if (relicId) return relics.find(relic => relic.id === relicId) || null;
  if (TFR_CLOAK_ITEM_NAMES.has(item?.name)) return relics.find(relic => relic.id === "cloak_feywilds") || null;
  return relics.find(relic => relic.name === item?.name) || null;
}

export function TFRAllWorldAndActorItems() {
  const items = [...(game.items?.contents || [])];
  for (const actor of game.actors?.contents || []) items.push(...(actor.items?.contents || []));
  return Array.from(new Map(items.filter(Boolean).map(item => [item.uuid || item.id, item])).values());
}

export async function TFRSyncSealedTrueNameDescriptions() {
  const result = { ok: true, checked: 0, updated: 0, skippedUnlocked: 0, failures: [] };
  if (!game.user?.isGM) return result;

  const relics = await TFRLoadRelics();
  for (const item of TFRAllWorldAndActorItems()) {
    const relic = TFRRelicForItem(item, relics);
    if (!relic?.trueName) continue;
    result.checked += 1;

    if (TFRRelicItemSignatureUnlocked(item)) {
      result.skippedUnlocked += 1;
      continue;
    }

    const current = String(item.system?.description?.value || "");
    const leaks = TFRTrueNameLeaks(relic, current);
    if (!leaks.length) continue;

    const stage = TFRRelicItemStage(item);
    const repaired = current.includes("first-relics-item-description")
      ? TFRBuildDescription(relic, stage, false)
      : TFRSealTrueNameText(relic, current, false);
    try {
      await item.update({ "system.description.value": repaired });
      result.updated += 1;
    } catch (error) {
      result.ok = false;
      result.failures.push({ item: item.uuid || item.name, relicId: relic.id, leaks });
      console.error(`The First Relics | Could not seal the true name in ${item.uuid || item.name}.`, error);
    }
  }

  if (result.updated) {
    console.log(`The First Relics | Sealed premature true names in ${result.updated} existing item description(s).`);
  }
  return result;
}

export async function TFRSyncProgressiveAppearanceDescriptions() {
  const result = { ok: true, checked: 0, updated: 0, skippedCustom: 0, failures: [] };
  if (!game.user?.isGM) return result;

  const relics = await TFRLoadRelics();
  const knownNames = await TFRKnownRelicNames();
  for (const item of TFRAllWorldAndActorItems()) {
    const relicId = item?.getFlag?.(TFR_MODULE_ID, "relicId") || item?.flags?.[TFR_MODULE_ID]?.relicId;
    const relic = relics.find(candidate => candidate.id === relicId);
    if (!relic) continue;

    result.checked += 1;
    const current = String(item.system?.description?.value || "");
    if (current && !current.includes("first-relics-item-description")) {
      result.skippedCustom += 1;
      continue;
    }

    const stage = TFRRelicItemStage(item);
    const signatureUnlocked = TFRRelicItemSignatureUnlocked(item);
    const expected = TFRBuildDescription(relic, stage, signatureUnlocked);
    // A generated name in another content language follows the description; custom names stay.
    const renamed = item.name !== relic.name && knownNames.get(relic.id)?.has(item.name);
    if (current === expected && !renamed) continue;

    try {
      await item.update({ "system.description.value": expected, ...(renamed ? { name: relic.name } : {}) });
      result.updated += 1;
    } catch (error) {
      result.ok = false;
      result.failures.push({ item: item.uuid || item.name, error: error?.message || String(error) });
      console.error(`The First Relics | Could not synchronize progressive manifestations for ${item.uuid || item.name}.`, error);
    }
  }

  if (result.updated) console.log(`The First Relics | Updated progressive manifestations in ${result.updated} item description(s).`);
  return result;
}

export async function TFRAuditTrueNameSealing() {
  const relics = await TFRLoadRelics();
  const rows = [];
  for (const relic of relics) {
    for (const stage of TFR_STAGES) {
      const description = TFRBuildDescription(relic, stage, false);
      const leaks = TFRTrueNameLeaks(relic, description);
      rows.push({
        relicId: relic.id,
        relic: relic.name,
        stage,
        sealed: leaks.length === 0,
        leaks: leaks.join(", ")
      });
    }
  }
  const failed = rows.filter(row => !row.sealed);
  console.table(rows);
  return { ok: failed.length === 0, checked: rows.length, failed, rows };
}

export async function TFRAuditProgressiveAppearanceUnlocks() {
  const relics = await TFRLoadRelics();
  const cases = [
    { stage: "dormant", signatureUnlocked: false, expectedCount: 1, label: "Dormant" },
    { stage: "awakened", signatureUnlocked: false, expectedCount: 2, label: "Awakened" },
    { stage: "exalted", signatureUnlocked: false, expectedCount: 3, label: "Exalted" },
    { stage: "exalted", signatureUnlocked: true, expectedCount: 4, label: "Final Form" }
  ];
  const rows = [];

  for (const relic of relics) {
    const appearanceTexts = [
      relic.lore?.appearanceDormant,
      relic.lore?.appearanceAwakened,
      relic.lore?.appearanceExalted,
      relic.lore?.appearanceSignature
    ];

    for (const testCase of cases) {
      const description = TFRBuildDescription(relic, testCase.stage, testCase.signatureUnlocked);
      const issues = [];
      appearanceTexts.forEach((text, index) => {
        if (!text) {
          issues.push(`appearance ${index + 1} missing from relic data`);
          return;
        }
        const visibleText = TFRSealTrueNameText(relic, text, testCase.signatureUnlocked);
        const shown = description.includes(visibleText);
        const shouldShow = index < testCase.expectedCount;
        if (shown !== shouldShow) issues.push(`${["Dormant", "Awakened", "Exalted", "Final Form"][index]} appearance ${shown ? "visible early" : "missing"}`);
      });
      if (relic.lore?.origin && description.includes(relic.lore.origin)) issues.push("GM origin leaked into player description");
      if (relic.lore?.hiddenSorrow && description.includes(relic.lore.hiddenSorrow)) issues.push("GM hidden sorrow leaked into player description");
      if (!testCase.signatureUnlocked && TFRTrueNameLeaks(relic, description).length) issues.push("true name leaked before 1000");

      rows.push({
        relic: relic.name,
        form: testCase.label,
        appearances: testCase.expectedCount,
        ok: issues.length === 0,
        issues: issues.join("; ")
      });
    }
  }

  const failed = rows.filter(row => !row.ok);
  console.log("========== THE FIRST RELICS PROGRESSIVE MANIFESTATION AUDIT ==========");
  console.table(rows);
  return { ok: failed.length === 0, checked: rows.length, failed, rows };
}

/** True when a description shows the charge count, in English or the relic content language. */
function TFRDescriptionShowsCharges(html, charges) {
  const text = String(html || "");
  const localized = TFRInContentLanguage(() => TFRT("The relic has <strong>{charges} charges</strong> and regains all expended charges daily at dawn.", { charges })).match(/<strong>[^<]*<\/strong>/)?.[0];
  return text.includes(`<strong>${charges} charges</strong>`) || (!!localized && text.includes(localized));
}

export async function TFRAuditFinalFormBonuses() {
  const relics = await TFRLoadRelics();
  const rows = [];

  for (let index = 0; index < relics.length; index++) {
    const relic = relics[index];
    const exalted = TFRBuildItem(relic, "exalted", index + 1, false);
    const finalForm = TFRBuildItem(relic, "exalted", index + 1, true);
    const exaltedBonus = TFRGetStageData(relic, "exalted", false).bonus;
    const finalBonus = TFRGetStageData(relic, "exalted", true).bonus;
    const exaltedCharges = Number(exalted.system?.uses?.max) || 0;
    const finalCharges = Number(finalForm.system?.uses?.max) || 0;
    const issues = [];

    if (exaltedBonus !== 3) issues.push(`750-999 bonus ${exaltedBonus} != 3`);
    if (finalBonus !== TFR_FINAL_FORM_BONUS) issues.push(`1000 bonus ${finalBonus} != ${TFR_FINAL_FORM_BONUS}`);
    if (exaltedCharges !== 10) issues.push(`750-999 charges ${exaltedCharges} != 10`);
    if (finalCharges !== TFR_FINAL_FORM_CHARGES) issues.push(`1000 charges ${finalCharges} != ${TFR_FINAL_FORM_CHARGES}`);
    if (!TFRHasUniversalRelicBonus(exalted, 3)) issues.push("Exalted effect is not +3");
    if (!TFRHasUniversalRelicBonus(finalForm, TFR_FINAL_FORM_BONUS)) issues.push(`Final Form effect is not +${TFR_FINAL_FORM_BONUS}`);
    if (exalted.flags?.[TFR_MODULE_ID]?.finalForm) issues.push("Final Form unlocks before 1000");
    if (!finalForm.flags?.[TFR_MODULE_ID]?.finalForm) issues.push("Final Form flag missing at 1000");
    if (!/Final Form Relic Bonus$/i.test(TFRRelicBonusEffect(finalForm)?.name || "")) issues.push("Final Form effect name missing");
    if (!finalForm.system?.description?.value?.includes(`<strong>+${TFR_FINAL_FORM_BONUS} AC</strong>`)) issues.push(`Final Form description does not show +${TFR_FINAL_FORM_BONUS} AC`);
    if (!TFRDescriptionShowsCharges(finalForm.system?.description?.value, TFR_FINAL_FORM_CHARGES)) issues.push(`Final Form description does not show ${TFR_FINAL_FORM_CHARGES} charges`);
    if (exalted.system?.description?.value?.includes(`<strong>+${TFR_FINAL_FORM_BONUS} AC</strong>`)) issues.push(`+${TFR_FINAL_FORM_BONUS} appears before 1000`);
    if (TFRDescriptionShowsCharges(exalted.system?.description?.value, TFR_FINAL_FORM_CHARGES)) issues.push(`${TFR_FINAL_FORM_CHARGES} charges appear before 1000`);

    rows.push({
      relic: relic.name,
      exaltedBonus,
      finalBonus,
      exaltedCharges,
      finalCharges,
      finalForm: !!finalForm.flags?.[TFR_MODULE_ID]?.finalForm,
      effect: TFRRelicBonusEffect(finalForm)?.name || "",
      ok: issues.length === 0,
      issues: issues.join("; ")
    });
  }

  const failed = rows.filter(row => !row.ok);
  console.log("========== THE FIRST RELICS FINAL FORM BONUS AUDIT ==========");
  console.table(rows);
  return { ok: failed.length === 0, checked: rows.length, failed, rows };
}

/** Runs fn after every earlier rebuild of the same relic has finished. */
export function TFRWithRelicLock(relicId, fn) {
  const previous = TFR_RELIC_LOCKS.get(relicId) || Promise.resolve();
  const run = previous.then(fn);
  TFR_RELIC_LOCKS.set(relicId, run.catch(() => {}));
  return run;
}

export async function TFRSyncFinalFormItems() {
  if (!game.user?.isGM) return [];
  const relics = await TFRLoadRelics();
  const rows = [];

  for (const relic of relics) {
    const state = await TFRGetRelicState(relic.id);
    if (!TFRSignatureUnlocked(relic, state, !!state?.signatureUnlocked)) continue;

    if (state.stage !== "exalted" || !state.signatureUnlocked) {
      state.stage = "exalted";
      state.signatureUnlocked = true;
      state.mood = TFRMoodFromAffinity(state.value);
      await TFRSetRelicState(relic.id, state);
    }

    // Copies are looked up inside the lock, after any earlier rebuild replaced them.
    await TFRWithRelicLock(relic.id, async () => {
      for (const item of TFRFindAllRelicItemCopies(relic)) {
        const ready = TFRRelicItemStage(item) === "exalted"
          && TFRRelicItemSignatureUnlocked(item)
          && !!item.getFlag(TFR_MODULE_ID, "finalForm")
          && TFRHasUniversalRelicBonus(item, TFR_FINAL_FORM_BONUS)
          && Number(item.system?.uses?.max) === TFR_FINAL_FORM_CHARGES
          && String(item.system?.description?.value || "").includes(`<strong>+${TFR_FINAL_FORM_BONUS} AC</strong>`)
          && TFRDescriptionShowsCharges(String(item.system?.description?.value || ""), TFR_FINAL_FORM_CHARGES);
        if (ready) continue;
        const rebuilt = await TFRUpdateRelicItem(item, "exalted", true);
        rows.push({ relic: relic.name, location: item.parent?.name || "World Item Directory", item: rebuilt?.name || item.name, synced: !!rebuilt });
      }
    });
  }

  if (rows.length) TFRNotifyInfo(TFRT("The First Relics: {rowsCount} Final Form item copy/copies synchronized to +{TFR_FINAL_FORM_BONUS} and {TFR_FINAL_FORM_CHARGES} charges.", { rowsCount: rows.length, TFR_FINAL_FORM_BONUS: TFR_FINAL_FORM_BONUS, TFR_FINAL_FORM_CHARGES: TFR_FINAL_FORM_CHARGES }));
  return rows;
}

/**
 * Rebuilds every copy of a relic at a stage. With `force: false`, copies that are already at that
 * stage are left alone: rebuilding replaces the item, so it is only done when something changes.
 */
export async function TFRUpdateAllRelicCopies(relic, stage, signatureUnlocked = false, { force = true } = {}) {
  await TFR_STARTUP_SYNC;
  return TFRWithRelicLock(relic.id, () => TFRUpdateAllRelicCopiesNow(relic, stage, signatureUnlocked, force));
}

/** True when the item already is the relic at this stage and signature state. */
export function TFRRelicCopyIsAtStage(item, stage, signatureUnlocked = false) {
  return TFRRelicItemStage(item) === stage && TFRRelicItemSignatureUnlocked(item) === !!signatureUnlocked;
}

async function TFRUpdateAllRelicCopiesNow(relic, stage, signatureUnlocked, force = true) {
  // Copies are looked up inside the lock, after any earlier rebuild replaced them.
  const copies = TFRFindAllRelicItemCopies(relic);
  if (!copies.length) {
    ui.notifications.warn(TFRT("The First Relics: No item copies found for {relicName}.", { relicName: relic.name }));
    return [];
  }

  const updated = [];
  for (const item of copies) {
    if (!force && TFRRelicCopyIsAtStage(item, stage, signatureUnlocked)) continue;
    // Do not call setFlag before rebuilding: with stale dnd5e Activity documents even a flag-only
    // update can trigger data preparation and throw cachedSpell errors. The rebuild writes the flag
    // into fresh item data atomically.
    const rebuilt = await TFRUpdateRelicItem(item, stage, !!signatureUnlocked);
    if (rebuilt) updated.push(rebuilt);
  }

  return updated;
}


const TFR_AFFINITY_LOCKS = new Map();

/** Runs fn after every earlier affinity change of the same relic has finished. */
function TFRWithAffinityLock(relicId, fn) {
  const previous = TFR_AFFINITY_LOCKS.get(relicId) || Promise.resolve();
  const run = previous.then(fn);
  TFR_AFFINITY_LOCKS.set(relicId, run.catch(() => {}));
  return run;
}

/**
 * What changes for the bearer when a relic moves between forms: bonus, charges and the abilities
 * gained or lost. `from` and `to` are { stage, signatureUnlocked }.
 */
export function TFRDescribeStageChange(relic, from, to) {
  const before = TFRGetStageData(relic, from.stage, from.signatureUnlocked);
  const after = TFRGetStageData(relic, to.stage, to.signatureUnlocked);
  const slotsBefore = TFRUnlockedActivitySlots(from.stage, from.signatureUnlocked);
  const slotsAfter = TFRUnlockedActivitySlots(to.stage, to.signatureUnlocked);
  const names = slots => slots.map(slot => TFRGetAbilityDefinition(relic, slot)?.name || slot);
  return {
    changed: from.stage !== to.stage || !!from.signatureUnlocked !== !!to.signatureUnlocked,
    rising: slotsAfter.length > slotsBefore.length || after.bonus > before.bonus,
    from: TFRDisplayStage(from.stage, from.signatureUnlocked),
    to: TFRDisplayStage(to.stage, to.signatureUnlocked),
    bonus: [before.bonus, after.bonus],
    charges: [before.charges, after.charges],
    gained: names(slotsAfter.filter(slot => !slotsBefore.includes(slot))),
    lost: names(slotsBefore.filter(slot => !slotsAfter.includes(slot))),
    revealsTrueName: !from.signatureUnlocked && !!to.signatureUnlocked
  };
}

/** Asks the GM before a relic changes form. Resolves true to go ahead. */
async function TFRConfirmStageChange(relic, change, value) {
  const bearers = TFRFindAllRelicItemCopies(relic).map(item => item.parent?.name).filter(Boolean);
  const list = names => names.map(TFREscapeHtml).join(", ");
  const lines = [
    TFRT("Affinity {value}: <strong>{from}</strong> → <strong>{to}</strong>.", { value, from: change.from, to: change.to }),
    TFRT("Universal relic bonus +{before} → +{after}; charges {chargesBefore} → {chargesAfter}.", { before: change.bonus[0], after: change.bonus[1], chargesBefore: change.charges[0], chargesAfter: change.charges[1] })
  ];
  if (change.gained.length) lines.push(TFRT("Unlocks: {abilities}.", { abilities: list(change.gained) }));
  if (change.lost.length) lines.push(TFRT("Locks again: {abilities}.", { abilities: list(change.lost) }));
  if (change.revealsTrueName) lines.push(TFRT("The relic reveals its true name, and the Final Form is announced to everyone in chat."));
  lines.push(bearers.length
    ? TFRT("Carried by: {bearers}. Their item is rebuilt at the new form; equipped, attuned and spent charges are kept.", { bearers: list(bearers) })
    : TFRT("No character carries this relic."));
  return !!await foundry.applications.api.DialogV2.confirm({
    window: { title: change.rising ? TFRT("{relicName} grows stronger", { relicName: relic.name }) : TFRT("{relicName} grows weaker", { relicName: relic.name }) },
    content: lines.map(line => `<p>${line}</p>`).join(""),
    rejectClose: false
  });
}

/**
 * Sets a relic's Affinity. When that moves the relic to another form, the GM is asked first
 * (pass `{ confirm: false }` to skip); declining leaves everything unchanged and returns null.
 * `{ deed: { label, delta, shared } }` records the change as a deed for the bearer's journal.
 * Item copies are rebuilt only when the form changes.
 */
export async function TFRSetRelicAffinity(relicId, value, reason = "", options = {}) {
  return TFRChangeRelicAffinity("set", relicId, value, reason, options);
}

const TFRNextAffinity = (kind, amount) => kind === "adjust" ? current => current + amount : () => amount;

/**
 * Every affinity change goes through here. Only a GM can make one, and with several GMs connected
 * it is carried out by the active GM's client; the GM who asked still answers the form-change question.
 */
async function TFRChangeRelicAffinity(kind, relicId, amount, reason, options = {}) {
  await TFR_STARTUP_SYNC;
  if (game.user && !game.user.isGM) {
    ui.notifications?.warn?.(TFRT("The First Relics: only a GM can change a relic's Affinity."));
    return null;
  }
  if (TFRShouldRelay() && options.confirm !== false) {
    const relic = await TFRGetRelicById(relicId);
    const state = TFRGetWorldState()[relicId] || TFRDefaultRelicState();
    if (relic) {
      const next = { ...state, value: Math.clamp(Number(TFRNextAffinity(kind, amount)(Number(state.value) || 0)) || 0, 0, 1000) };
      next.stage = TFRStageFromAffinity(next.value);
      next.signatureUnlocked = TFRSignatureUnlocked(relic, next, !!state.signatureUnlocked);
      const change = TFRDescribeStageChange(relic, { stage: state.stage || "dormant", signatureUnlocked: !!state.signatureUnlocked }, next);
      if (change.changed && !await TFRConfirmStageChange(relic, change, next.value)) {
        TFRNotifyInfo(TFRT("{relicName}: Affinity left at {value}.", { relicName: relic.name, value: Number(state.value) || 0 }));
        return null;
      }
    }
    options = { ...options, confirm: false };
  }
  return TFRRunOnActiveGM("changeAffinity", [kind, relicId, amount, reason, options]);
}

TFRRegisterGMOp("changeAffinity", (kind, relicId, amount, reason, options = {}) =>
  TFRWithAffinityLock(relicId, () => TFRSetRelicAffinityNow(relicId, TFRNextAffinity(kind, Number(amount) || 0), reason, options)));

async function TFRSetRelicAffinityNow(relicId, nextValue, reason = "", { confirm = true, deed = null } = {}) {
  const relic = await TFRGetRelicById(relicId);
  if (!relic) return ui.notifications.warn(TFRT("The First Relics: Relic not found: {relicId}", { relicId: relicId }));

  const data = await TFRGetRelicState(relicId);
  const previous = foundry.utils.deepClone(data);
  const previousStage = data.stage || "dormant";
  const wasSignatureUnlocked = !!data.signatureUnlocked;

  data.value = Math.clamp(Number(nextValue(Number(data.value) || 0)) || 0, 0, 1000);
  data.mood = TFRMoodFromAffinity(data.value);
  data.stage = TFRStageFromAffinity(data.value);
  data.timeline = data.timeline || [];
  data.signatureUnlocked = TFRSignatureUnlocked(relic, data, wasSignatureUnlocked);

  const change = TFRDescribeStageChange(relic, { stage: previousStage, signatureUnlocked: wasSignatureUnlocked }, data);
  if (change.changed && confirm && game.user?.isGM && !await TFRConfirmStageChange(relic, change, data.value)) {
    TFRNotifyInfo(TFRT("{relicName}: Affinity left at {value}.", { relicName: relic.name, value: Number(previous.value) || 0 }));
    return null;
  }

  if (reason) {
    data.timeline.push({
      time: Date.now(),
      value: data.value,
      reason: `${reason}; stage ${previousStage} → ${data.stage}`,
      // A deed is an affinity event in words a player may read; `shared` puts it in the bearer's journal.
      ...(deed ? { deed: String(deed.label || ""), delta: Number(deed.delta) || 0, shared: !!deed.shared } : {})
    });
  }

  if (!wasSignatureUnlocked && data.signatureUnlocked) {
    data.timeline.push({
      time: Date.now(),
      value: data.value,
      reason: TFRT("Final Form awakened. Universal relic bonuses increased to +{bonus}, maximum charges increased to {charges}, the Signature Ability unlocked, and the relic revealed its true name.", { bonus: TFR_FINAL_FORM_BONUS, charges: TFR_FINAL_FORM_CHARGES })
    });

    ChatMessage.create({
      content: `<div class="first-relics-note"><h1>${TFRT("Final Form Awakened")}</h1><h2>${relic.name}</h2><p>${TFRT("The relic reaches perfect harmony at 1000 Affinity. Its Universal Relic Bonus becomes +{bonus}, its maximum charges become {charges}, its true name is revealed, and its Signature Ability is no longer sealed.", { bonus: TFR_FINAL_FORM_BONUS, charges: TFR_FINAL_FORM_CHARGES })}</p></div>`
    });
  }

  await TFRBackupRelicProgress(relicId, previous, reason);
  await TFRSetRelicState(relicId, data);

  const open = data.signatureUnlocked ? [] : TFROpenSignatureRequirements(relic, data);
  if (TFRSignatureUnlockedFromAffinity(data.value) && open.length && game.user?.isGM) {
    TFRNotifyInfo(TFRT("{relicName} is at 1000 Affinity. Its Final Form waits for {count} hidden requirement(s): {requirements}", { relicName: relic.name, count: open.length, requirements: open.map(requirement => requirement.label).join("; ") }));
  }

  const copies = await TFRUpdateAllRelicCopies(relic, data.stage, data.signatureUnlocked, { force: false });
  if (copies.length) {
    ui.notifications.info(TFRT("{relicName}: stage synced to {value} on {copiesCount} item copy/copies.", { relicName: relic.name, value: TFRDisplayStage(data.stage, data.signatureUnlocked), copiesCount: copies.length }));
  }

  return data;
}

// ---- Progress backups, export and import ----

const TFR_PROGRESS_BACKUP_LIMIT = 30;

/** Remembers the progress entry an affinity change is about to replace (the newest 30 are kept). */
async function TFRBackupRelicProgress(relicId, previous, reason = "") {
  const backups = foundry.utils.deepClone(game.settings.get(TFR_MODULE_ID, "relicProgressBackups") || []);
  backups.unshift({ time: Date.now(), relicId, reason: String(reason || ""), state: previous });
  await game.settings.set(TFR_MODULE_ID, "relicProgressBackups", backups.slice(0, TFR_PROGRESS_BACKUP_LIMIT));
}

/** The saved progress backups, newest first, as rows for the console: index, when, relic, Affinity, reason. */
export function TFRListProgressBackups() {
  return (game.settings.get(TFR_MODULE_ID, "relicProgressBackups") || []).map((backup, index) => ({
    index,
    when: new Date(backup.time).toLocaleString(),
    relic: backup.relicId,
    affinityBefore: Number(backup.state?.value) || 0,
    stageBefore: backup.state?.stage || "dormant",
    replacedBy: backup.reason
  }));
}

/** Puts a relic back to the progress saved in backup `index` (0 is the newest) and syncs its item copies. */
export async function TFRRestoreProgressBackup(index = 0) {
  if (!game.user?.isGM) return ui.notifications.warn(TFRT("The First Relics: GM only."));
  await TFR_STARTUP_SYNC;
  const backup = (game.settings.get(TFR_MODULE_ID, "relicProgressBackups") || [])[index];
  const relic = backup ? await TFRGetRelicById(backup.relicId) : null;
  if (!relic) return ui.notifications.warn(TFRT("The First Relics: No progress backup at index {index}.", { index }));
  return TFRWithAffinityLock(relic.id, async () => {
    await TFRBackupRelicProgress(relic.id, await TFRGetRelicState(relic.id), `Restored backup from ${new Date(backup.time).toLocaleString()}`);
    const state = foundry.utils.deepClone(backup.state);
    await TFRSetRelicState(relic.id, state);
    await TFRUpdateAllRelicCopies(relic, state.stage || "dormant", !!state.signatureUnlocked, { force: false });
    TFRNotifyInfo(TFRT("{relicName}: progress restored to Affinity {value}.", { relicName: relic.name, value: Number(state.value) || 0 }));
    return state;
  });
}

/**
 * One relic's progress with every field present and consistent: Affinity clamped to 0-1000, and
 * mood, stage and signature derived from it. Unknown fields are kept.
 */
export function TFRNormalizeRelicState(entry = {}) {
  const value = Math.min(1000, Math.max(0, Number(entry?.value) || 0));
  const object = candidate => (candidate && typeof candidate === "object" && !Array.isArray(candidate) ? candidate : {});
  return {
    ...TFRDefaultRelicState(),
    ...object(entry),
    value,
    // A saved mood is kept: a relic nobody has interacted with yet is "Watching", not what its Affinity of 0 implies.
    mood: typeof entry?.mood === "string" && entry.mood ? entry.mood : TFRMoodFromAffinity(value),
    stage: TFRStageFromAffinity(value),
    // The Final Form also needs the hidden requirements, which this function cannot see: a saved
    // unlock is kept at 1000 Affinity, and nothing is unlocked here.
    signatureUnlocked: TFRSignatureUnlockedFromAffinity(value) && !!entry?.signatureUnlocked,
    refusesAttunement: !!entry?.refusesAttunement,
    questCompleted: !!entry?.questCompleted,
    notes: String(entry?.notes ?? ""),
    timeline: Array.isArray(entry?.timeline) ? entry.timeline : [],
    requirements: object(entry?.requirements),
    dreamsSent: object(entry?.dreamsSent),
    memoriesUnlocked: object(entry?.memoriesUnlocked)
  };
}

/** Every relic's progress as a plain object that TFRImportProgress accepts. */
export function TFRProgressSnapshot() {
  return {
    module: TFR_MODULE_ID,
    format: 1,
    exported: new Date().toISOString(),
    world: game.world?.id || "",
    relicState: TFRGetWorldState()
  };
}

/** Downloads every relic's progress as a JSON file and returns the snapshot. */
export function TFRExportProgress() {
  const snapshot = TFRProgressSnapshot();
  const name = `first-relics-progress-${snapshot.world || "world"}-${snapshot.exported.slice(0, 10)}.json`;
  foundry.utils.saveDataToFile?.(JSON.stringify(snapshot, null, 2), "application/json", name);
  TFRNotifyInfo(TFRT("The First Relics: relic progress saved as {name}.", { name }));
  return snapshot;
}

/**
 * Checks an exported snapshot (object or JSON text) against the known relics.
 * Returns { ok, error?, relicState, unknown: [ids], relics: [ids] }; entries are normalized.
 */
export function TFRReadProgressSnapshot(input, knownIds) {
  let snapshot = input;
  if (typeof input === "string") {
    try { snapshot = JSON.parse(input); } catch (error) { return { ok: false, error: "not valid JSON", relicState: {}, unknown: [], relics: [] }; }
  }
  const source = snapshot?.relicState;
  if (snapshot?.module !== TFR_MODULE_ID || !source || typeof source !== "object" || Array.isArray(source)) {
    return { ok: false, error: "not a First Relics progress export", relicState: {}, unknown: [], relics: [] };
  }
  const relicState = {};
  const unknown = [];
  for (const [relicId, entry] of Object.entries(source)) {
    if (knownIds.includes(relicId)) relicState[relicId] = TFRNormalizeRelicState(entry);
    else unknown.push(relicId);
  }
  return { ok: true, relicState, unknown, relics: Object.keys(relicState) };
}

/**
 * Replaces the progress of the relics in an exported snapshot and syncs their item copies.
 * The progress it replaces is kept in the backups. Returns the read result, or null if refused.
 */
export async function TFRImportProgress(input) {
  if (!game.user?.isGM) return ui.notifications.warn(TFRT("The First Relics: GM only."));
  await TFR_STARTUP_SYNC;
  const relics = await TFRLoadRelics();
  const read = TFRReadProgressSnapshot(input, relics.map(relic => relic.id));
  if (!read.ok) {
    ui.notifications.warn(TFRT("The First Relics: this is {error}; nothing was imported.", { error: read.error }));
    return read;
  }
  for (const relic of relics.filter(candidate => read.relicState[candidate.id])) {
    await TFRWithAffinityLock(relic.id, async () => {
      const state = read.relicState[relic.id];
      await TFRBackupRelicProgress(relic.id, await TFRGetRelicState(relic.id), "Replaced by an imported progress file");
      await TFRSetRelicState(relic.id, state);
      await TFRUpdateAllRelicCopies(relic, state.stage, state.signatureUnlocked, { force: false });
    });
  }
  TFRNotifyInfo(TFRT("The First Relics: progress imported for {count} relic(s).", { count: read.relics.length }));
  return read;
}

export async function TFRGetRelicById(relicId) {
  const relics = await TFRLoadRelics();
  return relics.find(r => r.id === relicId);
}

export function TFRMoodFromAffinity(value) {
  value = Number(value) || 0;
  if (value <= 50) return "Rejected";
  if (value <= 200) return "Silent";
  if (value <= 399) return "Watching";
  if (value <= 649) return "Curious";
  if (value <= 849) return "Satisfied";
  return "Resonating";
}

/** Display label for a stored mood id (moods are saved in English in relic state). */
export function TFRMoodLabel(mood) {
  const labels = {
    Rejected: TFRT("Rejected"),
    Silent: TFRT("Silent"),
    Watching: TFRT("Watching"),
    Curious: TFRT("Curious"),
    Satisfied: TFRT("Satisfied"),
    Resonating: TFRT("Resonating")
  };
  return labels[mood] ?? mood;
}

export function TFRStageFromAffinity(value) {
  value = Number(value) || 0;
  if (value >= 750) return "exalted";
  if (value >= 300) return "awakened";
  return "dormant";
}


export function TFRSignatureUnlockedFromAffinity(value) {
  return (Number(value) || 0) >= 1000;
}

/**
 * The hidden requirements a relic still needs before its Final Form. "reach_1000" is met by the
 * Affinity itself, so it is never listed.
 */
export function TFROpenSignatureRequirements(relic, state) {
  return (relic?.hiddenRequirements || []).filter(requirement =>
    (requirement.requiredFor ?? "signature") === "signature"
    && requirement.id !== "reach_1000"
    && !state?.requirements?.[requirement.id]);
}

/**
 * Whether the Final Form is unlocked: 1000 Affinity and every hidden requirement completed.
 * Once unlocked it stays unlocked while Affinity stays at 1000, so clearing a requirement later
 * (or updating a world whose relic reached the Final Form before requirements gated it) does not
 * take it away.
 */
export function TFRSignatureUnlocked(relic, state, wasUnlocked = false) {
  if (!TFRSignatureUnlockedFromAffinity(state?.value)) return false;
  return !!wasUnlocked || !TFROpenSignatureRequirements(relic, state).length;
}



async function TFRFindRelicItem(actor, relic) {
  if (!relic) return null;
  const matches = item => {
    const relicId = item?.getFlag?.(TFR_MODULE_ID, "relicId") || item?.flags?.[TFR_MODULE_ID]?.relicId;
    if (relicId === relic.id || item?.name === relic.name) return true;
    return relic.id === "cloak_feywilds" && TFR_CLOAK_ITEM_NAMES.has(item?.name);
  };
  return actor?.items?.find?.(matches) || game.items?.find?.(matches) || null;
}

export async function TFRSyncStageFromAffinity(actor, relicId, value, reason = "Affinity threshold sync") {
  if (!game.user.isGM || !actor) return null;

  const relic = await TFRGetRelicById(relicId);
  if (!relic) {
    ui.notifications.warn(TFRT("The First Relics: Relic data not found for {relicId}", { relicId: relicId }));
    return null;
  }

  const stage = TFRStageFromAffinity(value);
  const data = await TFRInitActorRelicData(actor, relicId);
  const previousStage = data.stage || "dormant";

  data.value = Math.clamp(Number(value) || 0, 0, 1000);
  data.mood = TFRMoodFromAffinity(data.value);
  data.stage = stage;
  data.signatureUnlocked = TFRSignatureUnlockedFromAffinity(data.value);
  data.timeline = data.timeline || [];
  data.timeline.push({
    time: Date.now(),
    value: data.value,
    reason: `${reason}; stage ${previousStage} → ${stage}`
  });
  await actor.setFlag("the-first-relics", `affinity.${relicId}`, data);

  const item = await TFRFindRelicItem(actor, relic);
  if (item) {
    const itemStage = item.getFlag("the-first-relics", "stage") || "dormant";
    const itemSignatureUnlocked = !!item.getFlag("the-first-relics", "signatureUnlocked");
    if (itemStage !== stage || itemSignatureUnlocked !== data.signatureUnlocked) {
      await TFRUpdateRelicItem(item, stage, data.signatureUnlocked);
      ui.notifications.info(TFRT("{relicName}: Affinity threshold reached. Stage set to {value}.", { relicName: relic.name, value: TFRDisplayStage(stage, data.signatureUnlocked) }));
    }
  } else {
    ui.notifications.warn(TFRT("The First Relics: Relic item not found for {relicName}. Stage saved on actor only.", { relicName: relic.name }));
  }

  return stage;
}


