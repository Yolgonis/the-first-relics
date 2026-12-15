import "./15-automation-audits.js"; // keeps the original load order
import {
  TFRLoadRelics,
  TFRNotifyInfo,
  TFRNotifyWarn,
  TFRT,
  TFR_ACTIVITY_SLOTS,
  TFR_FINAL_FORM_BONUS,
  TFR_FINAL_FORM_CHARGES,
  TFR_MODULE_ID,
  TFR_STARTUP_SYNC,
  TFR_VERSION
} from "./00-core.js";
import { TFRGetStageData, TFRIsFinalForm } from "./01-stages-and-text.js";
import {
  TFRAbilityDefinitions,
  TFRBuildDescription,
  TFRGetAbilityDefinition,
  TFRRuntimeWorkCoveredByNativeEffects
} from "./03-activities.js";
import {
  TFRBuildActivities,
  TFRBuildItem,
  TFRBuildItemEffects,
  TFRHasUniversalRelicBonus,
  TFRRequiredStageForSlot,
  TFRUpdateRelicItem
} from "./04-items.js";
import { TFRCreateAll } from "./05-journal.js";
import {
  TFRAuditFinalFormBonuses,
  TFRAuditProgressiveAppearanceUnlocks,
  TFRAuditTrueNameSealing,
  TFRGetRelicState,
  TFRGetWorldState,
  TFRMoodFromAffinity,
  TFRSetRelicState,
  TFRSetWorldState
} from "./06-relic-state.js";
import { TFRRelicAbilityRuntimeSpec } from "./14-ability-runtime.js";
import { TFRAuditStageSyncSafety, TFRSyncAllInventoryStages } from "./15-automation-audits.js";
import { TFRAuditRuntimeCoverage } from "./17-coverage-audits.js";

export const TFR_TEST_LAB_FOLDER = "The First Relics — Test Lab";

export function TFRActivityCount(itemOrActivities) {
  const acts = itemOrActivities?.system?.activities ?? itemOrActivities;
  if (!acts) return 0;
  if (typeof acts.size === "number") return acts.size;
  if (typeof acts.contents !== "undefined" && Array.isArray(acts.contents)) return acts.contents.length;
  if (typeof acts.entries === "function") return Array.from(acts.entries()).length;
  if (typeof acts.keys === "function") return Array.from(acts.keys()).length;
  if (typeof acts.toObject === "function") return Object.keys(acts.toObject()).length;
  if (typeof acts === "object") return Object.keys(acts).length;
  return 0;
}

export function TFRGetTestLabBackupState() {
  try { return foundry.utils.deepClone(game.settings.get("the-first-relics", "testLabBackupState")); }
  catch (err) { return null; }
}

async function TFRSetTestLabBackupState(state) {
  return game.settings.set("the-first-relics", "testLabBackupState", state ?? null);
}

export async function TFRBackupWorldStateForTestLab(force = false) {
  const existing = TFRGetTestLabBackupState();
  if (existing && !force) return existing;
  const current = TFRGetWorldState();
  await TFRSetTestLabBackupState(current);
  return current;
}



export async function TFRGetOrCreateTestFolder(type = "Actor") {
  let folder = game.folders.find(f => f.type === type && f.name === TFR_TEST_LAB_FOLDER);
  if (!folder) folder = await Folder.create({ name: TFR_TEST_LAB_FOLDER, type });
  return folder;
}

export async function TFRDeleteTestLab() {
  if (!game.user.isGM) return ui.notifications.warn(TFRT("The First Relics Test Lab: GM only."));
  const folderIds = game.folders.filter(f => f.name === TFR_TEST_LAB_FOLDER && f.type === "Actor").map(f => f.id);
  const actors = game.actors.filter(a => a.getFlag("the-first-relics", "testLab") || folderIds.includes(a.folder?.id));
  if (actors.length) await Actor.deleteDocuments(actors.map(a => a.id));
  for (const f of game.folders.filter(f => f.name === TFR_TEST_LAB_FOLDER)) {
    try { await f.delete(); } catch (err) { console.warn("Could not delete Test Lab folder", err); }
  }
  ui.notifications.info(TFRT("The First Relics Test Lab deleted: {actorsCount} actors.", { actorsCount: actors.length }));
  return { actors: actors.length };
}

export async function TFRRestoreAfterTestLab() {
  if (!game.user.isGM) return ui.notifications.warn(TFRT("The First Relics Test Lab: GM only."));
  await TFR_STARTUP_SYNC;
  await TFRDeleteTestLab();
  const backup = TFRGetTestLabBackupState();
  if (backup) {
    await TFRSetWorldState(backup);
    // The lab promotes source world items to Exalted for cloning. Restoring only
    // the affinity setting would leave those documents out of sync, so rebuild
    // every real copy against the restored stages before discarding the backup.
    await TFRSyncAllInventoryStages();
    await TFRSetTestLabBackupState(null);
    ui.notifications.info(TFRT("The First Relics Test Lab restored: actors deleted, previous relic state restored, and item stages synchronized."));
    return { restored: true };
  }
  ui.notifications.info(TFRT("The First Relics Test Lab restored: actors deleted. No backup state was present."));
  return { restored: false };
}

async function TFRResetTestLab(options = {}) {
  if (!game.user.isGM) return ui.notifications.warn(TFRT("The First Relics Test Lab: GM only."));
  await TFR_STARTUP_SYNC;
  const backup = TFRGetTestLabBackupState() || TFRGetWorldState();
  await TFRSetTestLabBackupState(backup);
  await TFRDeleteTestLab();
  await TFRSetWorldState({});
  return TFRCreateTestLab({ ...options, preserveBackup: true });
}

async function TFRDestroyTestLab() {
  return TFRRestoreAfterTestLab();
}


function TFRTestActorName(relic) {
  return `TFR Test — ${relic.name}`;
}

export async function TFRCreateTestActor(relic, folder) {
  const existing = game.actors.getName(TFRTestActorName(relic));
  if (existing) return existing;
  return Actor.create({
    name: TFRTestActorName(relic),
    type: "character",
    folder: folder?.id,
    img: relic.icon || "icons/svg/mystery-man.svg",
    flags: { "the-first-relics": { testLab: true, relicId: relic.id } },
    system: {
      abilities: {
        str: { value: 16, proficient: 1 },
        dex: { value: 16, proficient: 1 },
        con: { value: 16, proficient: 1 },
        int: { value: 14, proficient: 1 },
        wis: { value: 14, proficient: 1 },
        cha: { value: 14, proficient: 1 }
      },
      attributes: {
        hp: { value: 120, max: 120, temp: 0 },
        ac: { flat: 16, calc: "flat" },
        prof: 4
      },
      details: {
        level: 12,
        biography: { value: `<p>Generated by The First Relics Test Lab for ${relic.name}.</p>` }
      }
    }
  }, { renderSheet: false, render: false });
}

async function TFRPrepareRelicForTestActor(actor, relic, stage = "exalted", affinity = 1000) {
  const oldItems = actor.items.filter(i => i.getFlag("the-first-relics", "relicId") === relic.id || i.name === relic.name);
  if (oldItems.length) await actor.deleteEmbeddedDocuments("Item", oldItems.map(i => i.id));

  const relics = await TFRLoadRelics();
  const index = Math.max(1, relics.findIndex(r => r.id === relic.id) + 1);
  const signatureUnlocked = affinity >= 1000;

  // Ensure the world item exists, then clone it into the actor.
  let worldItem = game.items.find(i => i.getFlag("the-first-relics", "relicId") === relic.id || i.name === relic.name);

  if (!worldItem) {
    // If createAll was not run first, create this relic item now using the module's normal creation path.
    const itemData = {
      name: relic.name,
      type: "equipment",
      img: relic.icon || "icons/svg/item-bag.svg",
      system: {
        description: { value: TFRBuildDescription(relic, stage, affinity >= 1000) },
        source: "The First Relics",
        equipped: true,
        attuned: true,
        quantity: 1,
        weight: 0,
        price: { value: 0, denomination: "gp" },
        rarity: "legendary",
        identified: true,
        uses: { spent: 0, max: String(TFRGetStageData(relic, stage, signatureUnlocked).charges), recovery: [{ period: "dawn", type: "recoverAll" }] },
        activities: TFRBuildActivities(relic, stage, index, signatureUnlocked)
      },
      flags: {
        "the-first-relics": {
          relicId: relic.id,
          stage,
          nativeWorkflow: true,
          signatureUnlocked,
          finalForm: TFRIsFinalForm(stage, signatureUnlocked),
          testLab: false
        }
      }
    };
    worldItem = await Item.create(itemData, { render: false, renderSheet: false });
  }

  // Update the world item stage first through existing module flow when possible.
  try {
    await worldItem.setFlag("the-first-relics", "signatureUnlocked", signatureUnlocked);
    worldItem = await TFRUpdateRelicItem(worldItem, stage, signatureUnlocked) || worldItem;
  } catch (err) {
    console.warn("The First Relics Test Lab: world item stage sync fallback", err);
  }

  const itemData = worldItem.toObject();
  delete itemData._id;

  // Playtest actors should be ready to test immediately. World relics stay unequipped by default,
  // but cloned lab relics are equipped/attuned so dnd5e chat cards do not show misleading warnings.
  itemData.system = itemData.system || {};
  itemData.system.equipped = true;
  itemData.system.attuned = true;
  itemData.system.proficient = itemData.system.proficient ?? 1;
  itemData.system.activities = TFRBuildActivities(relic, stage, index, signatureUnlocked);
  itemData.system.description = itemData.system.description || {};
  itemData.system.description.value = TFRBuildDescription(relic, stage, signatureUnlocked);
  itemData.effects = TFRBuildItemEffects(relic, stage, signatureUnlocked);

  itemData.flags = itemData.flags || {};
  itemData.flags["the-first-relics"] = {
    ...(itemData.flags["the-first-relics"] || {}),
    relicId: relic.id,
    stage,
    nativeWorkflow: true,
    signatureUnlocked,
    finalForm: TFRIsFinalForm(stage, signatureUnlocked),
    testLab: true
  };

  const [item] = await actor.createEmbeddedDocuments("Item", [itemData], { render: false, renderSheet: false });

  const state = await TFRGetRelicState(relic.id);
  state.value = affinity;
  state.stage = stage;
  state.signatureUnlocked = signatureUnlocked;
  state.mood = TFRMoodFromAffinity(affinity);
  state.timeline = state.timeline || [];
  state.timeline.push({
    time: Date.now(),
    value: affinity,
    type: "Test Lab",
    reason: `[Test Lab] ${actor.name} prepared at ${stage}/${affinity}`
  });
  await TFRSetRelicState(relic.id, state);

  return item;
}


export async function TFRCreateTestLab(options = {}) {
  if (!game.user.isGM) return ui.notifications.warn(TFRT("The First Relics Test Lab: GM only."));
  await TFR_STARTUP_SYNC;
  const stage = options.stage || "exalted";
  const affinity = Number(options.affinity ?? 1000);

  if (!options.preserveBackup) await TFRBackupWorldStateForTestLab(false);
  await TFRDeleteTestLab();

  const relics = await TFRLoadRelics();

  // Create missing world relic items automatically so the lab can be run directly.
  const missingWorldItems = relics.filter(r => !game.items.find(i => i.getFlag("the-first-relics", "relicId") === r.id || i.name === r.name));
  if (missingWorldItems.length) {
    ui.notifications.info(TFRT("The First Relics Test Lab: creating {missingWorldItemsCount} missing world relic item(s).", { missingWorldItemsCount: missingWorldItems.length }));
    await TFRCreateAll();
  }

  const folder = await TFRGetOrCreateTestFolder("Actor");
  const rows = [];

  for (const relic of relics) {
    const actor = await TFRCreateTestActor(relic, folder);
    const item = await TFRPrepareRelicForTestActor(actor, relic, stage, affinity);
    rows.push({
      actor: actor.name,
      relic: relic.name,
      item: item.name,
      stage,
      affinity,
      activities: TFRActivityCount(item)
    });
  }

  console.table(rows);
  ui.notifications.info(TFRT("The First Relics Test Lab created: {rowsCount} actors with relics.", { rowsCount: rows.length }));
  return rows;
}

export async function TFRAuditTestLab() {
  const relics = await TFRLoadRelics();
  const rows = [];

  for (let index = 0; index < relics.length; index++) {
    const relic = relics[index];
    const actor = game.actors.getName(TFRTestActorName(relic));
    const item = actor?.items.find(i => i.getFlag("the-first-relics", "relicId") === relic.id || i.name === relic.name);
    const stage = item?.getFlag("the-first-relics", "stage") || "";
    const signature = !!item?.getFlag("the-first-relics", "signatureUnlocked");
    const finalForm = !!item?.getFlag("the-first-relics", "finalForm");
    const finalBonus = item ? TFRHasUniversalRelicBonus(item, TFR_FINAL_FORM_BONUS) : false;
    const finalCharges = Number(item?.system?.uses?.max) === TFR_FINAL_FORM_CHARGES;
    const expectedActivities = Object.keys(TFRBuildActivities(relic, "exalted", index + 1, true) || {}).length;
    const actualActivities = TFRActivityCount(item);
    const issues = [];
    if (!actor) issues.push("missing actor");
    if (!item) issues.push("missing relic item");
    if (item && stage !== "exalted") issues.push(`stage ${stage || "blank"} != exalted`);
    if (item && !signature) issues.push("signature not unlocked");
    if (item && !finalForm) issues.push("final form not unlocked");
    if (item && !finalBonus) issues.push(`universal relic bonus is not +${TFR_FINAL_FORM_BONUS}`);
    if (item && !finalCharges) issues.push(`maximum charges are not ${TFR_FINAL_FORM_CHARGES}`);
    if (item && actualActivities !== expectedActivities) issues.push(`activities ${actualActivities} != ${expectedActivities}`);

    rows.push({
      relic: relic.name,
      actor: actor?.name || "MISSING",
      hasItem: !!item,
      stage,
      signature,
      finalForm,
      finalBonus,
      finalCharges,
      expectedActivities,
      activities: actualActivities,
      activityOK: actualActivities === expectedActivities,
      icon: item?.img || "",
      ok: issues.length === 0,
      issues: issues.join("; ")
    });
  }

  console.table(rows);
  const failed = rows.filter(r => !r.ok);
  if (failed.length) ui.notifications.warn(TFRT("The First Relics Test Lab: {failedCount} issue(s). Check console.", { failedCount: failed.length }));
  else ui.notifications.info(TFRT("The First Relics Test Lab audit passed."));
  return rows;
}



export async function TFRRunDiagnostics(options = {}) {
  const relics = await TFRLoadRelics();
  const rows = [];
  let totalExpected = 0;
  let totalActual = 0;
  let iconsOK = 0;

  for (let i = 0; i < relics.length; i++) {
    const relic = relics[i];
    const worldItem = game.items.find(it => it.getFlag("the-first-relics", "relicId") === relic.id || it.name === relic.name);
    const actor = game.actors.getName(TFRTestActorName(relic));
    const actorItem = actor?.items.find(it => it.getFlag("the-first-relics", "relicId") === relic.id || it.name === relic.name);
    const item = actorItem || worldItem;
    // Compare against the item's own stage; a Dormant/Awakened copy legitimately has fewer
    // activities than an Exalted one, so it must not count as a failure.
    const itemStage = item?.getFlag("the-first-relics", "stage") || "dormant";
    const itemSignature = !!item?.getFlag("the-first-relics", "signatureUnlocked");
    const generated = TFRBuildActivities(relic, itemStage, i + 1, itemSignature);
    const expectedActivities = Object.keys(generated || {}).length;
    const actualActivities = TFRActivityCount(item);
    const iconOK = !!(item?.img || relic.icon) && !(item?.img || relic.icon).includes("item-bag.svg");

    totalExpected += expectedActivities;
    totalActual += actualActivities;
    if (iconOK) iconsOK++;

    rows.push({
      relic: relic.name,
      worldItem: !!worldItem,
      testActor: !!actor,
      actorItem: !!actorItem,
      iconOK,
      expectedActivities,
      actualActivities,
      activityOK: actualActivities === expectedActivities,
      stage: item?.getFlag("the-first-relics", "stage") || "",
      signature: !!item?.getFlag("the-first-relics", "signatureUnlocked")
    });
  }

  console.table(rows);
  const failed = rows.filter(r => !r.worldItem || !r.iconOK || !r.activityOK);
  const summary = {
    relics: `${relics.length}/${Object.keys(TFRAbilityDefinitions()).length}`,
    icons: `${iconsOK}/${relics.length}`,
    activities: `${totalActual}/${totalExpected}`,
    failures: failed.length,
    status: failed.length ? "NEEDS ATTENTION" : "READY FOR PLAYTEST"
  };
  console.log("========== THE FIRST RELICS DIAGNOSTICS ==========");
  console.table([summary]);
  if (failed.length) TFRNotifyWarn(TFRT("The First Relics Diagnostics: {failedCount} issue(s). Check console.", { failedCount: failed.length }));
  else TFRNotifyInfo(TFRT("The First Relics Diagnostics: READY FOR PLAYTEST."));
  return { summary, rows };
}

export async function TFRRunPlaytestHealthCheck() {
  const diagnostics = await TFRRunDiagnostics();
  const qaMatrix = await TFRAuditRelicQAMatrix();
  const runtimeCoverage = await TFRAuditRuntimeCoverage();
  const relicCleanup = await TFRAuditRelicCleanup();
  const testLabRows = await TFRAuditTestLab();
  const testLabIssues = testLabRows.filter(row => !row.ok).length;
  const checks = [
    {
      check: "Diagnostics",
      issues: Number(diagnostics?.summary?.failures || 0),
      status: diagnostics?.summary?.status || ""
    },
    {
      check: "Relic QA Matrix",
      issues: Number(qaMatrix?.summary?.issues || 0),
      status: qaMatrix?.summary?.status || ""
    },
    {
      check: "Runtime Coverage",
      issues: Number(runtimeCoverage?.summary?.issues || 0),
      status: runtimeCoverage?.summary?.status || ""
    },
    {
      check: "Relic Cleanup",
      issues: Number(relicCleanup?.summary?.issues || 0),
      status: relicCleanup?.summary?.status || ""
    },
    {
      check: "Exalted Test Lab",
      issues: testLabIssues,
      status: testLabIssues ? "NEEDS ATTENTION" : "TEST LAB READY"
    }
  ];
  const issues = checks.reduce((total, row) => total + row.issues, 0);
  const summary = {
    checks: checks.length,
    issues,
    status: issues ? "NEEDS ATTENTION" : "PLAYTEST STABLE"
  };

  console.log("========== THE FIRST RELICS PLAYTEST HEALTH CHECK ==========");
  console.table(checks);
  console.table([summary]);
  if (issues) {
    console.info("The First Relics Playtest Health Check next steps:", [
      "Run Create Playtest Lab if Exalted Test Lab actors are missing.",
      "Run Rebuild Existing Relics after replacing the module folder.",
      "Review issue tables above before testing selected relic quick actions."
    ]);
    TFRNotifyWarn(TFRT("The First Relics Playtest Health Check: {issues} issue(s). Check console.", { issues: issues }));
  } else {
    TFRNotifyInfo(TFRT("The First Relics Playtest Health Check: PLAYTEST STABLE."));
  }
  return { summary, checks, diagnostics, qaMatrix, runtimeCoverage, relicCleanup, testLabRows };
}

async function TFRFetchModuleText(path) {
  const response = await fetch(`modules/${TFR_MODULE_ID}/${path}`);
  if (!response?.ok) throw new Error(`Could not fetch ${path}`);
  return response.text();
}

export async function TFRRunReleaseCandidateCheck() {
  const checks = [];
  const issues = [];
  let stageSafetyRows = [];
  let trueNameAudit = null;
  let appearanceAudit = null;
  let finalFormAudit = null;
  const addCheck = (check, ok, status, detail = "") => {
    const row = { check, issues: ok ? 0 : 1, status, detail };
    checks.push(row);
    if (!ok) issues.push({ check, issue: detail || status });
  };

  const playtest = await TFRRunPlaytestHealthCheck();
  addCheck(
    "Playtest Health",
    Number(playtest?.summary?.issues || 0) === 0,
    playtest?.summary?.status || "",
    `${playtest?.summary?.checks || 0} checks, ${playtest?.summary?.issues || 0} issue(s)`
  );

  try {
    stageSafetyRows = await TFRAuditStageSyncSafety();
    const stageSafetyIssues = stageSafetyRows.filter(row => !row.ok).length;
    addCheck(
      "Stage Rebuild Safety",
      stageSafetyIssues === 0,
      stageSafetyIssues ? "NEEDS ATTENTION" : "CREATE-VALIDATE-DELETE READY",
      `${stageSafetyRows.length} strategy/item check(s), ${stageSafetyIssues} issue(s)`
    );
  } catch (error) {
    addCheck("Stage Rebuild Safety", false, "NEEDS ATTENTION", error?.message || String(error));
  }

  try {
    trueNameAudit = await TFRAuditTrueNameSealing();
    addCheck(
      "True Name Sealing",
      !!trueNameAudit?.ok,
      trueNameAudit?.ok ? "SEALED UNTIL 1000" : "NEEDS ATTENTION",
      `${trueNameAudit?.checked || 0} pre-Signature description check(s), ${trueNameAudit?.failed?.length || 0} issue(s)`
    );
  } catch (error) {
    addCheck("True Name Sealing", false, "NEEDS ATTENTION", error?.message || String(error));
  }

  try {
    appearanceAudit = await TFRAuditProgressiveAppearanceUnlocks();
    addCheck(
      "Progressive Player Lore",
      !!appearanceAudit?.ok,
      appearanceAudit?.ok ? "STAGE-GATED / GM SECRETS SEALED" : "NEEDS ATTENTION",
      `${appearanceAudit?.checked || 0} relic/form description check(s), ${appearanceAudit?.failed?.length || 0} issue(s)`
    );
  } catch (error) {
    addCheck("Progressive Player Lore", false, "NEEDS ATTENTION", error?.message || String(error));
  }

  try {
    finalFormAudit = await TFRAuditFinalFormBonuses();
    addCheck(
      "Final Form +5 / 15 Charges",
      !!finalFormAudit?.ok,
      finalFormAudit?.ok ? "1000 AFFINITY / +5 / 15 READY" : "NEEDS ATTENTION",
      `${finalFormAudit?.checked || 0} relic build check(s), ${finalFormAudit?.failed?.length || 0} issue(s)`
    );
  } catch (error) {
    addCheck("Final Form +5 / 15 Charges", false, "NEEDS ATTENTION", error?.message || String(error));
  }

  try {
    const manifest = JSON.parse(await TFRFetchModuleText("module.json"));
    addCheck("Manifest Version", manifest.version === TFR_VERSION, manifest.version || "missing", `expected ${TFR_VERSION}`);
    addCheck("Foundry Compatibility", manifest.compatibility?.minimum === "13" && !!manifest.compatibility?.verified, "Foundry v13", `verified ${manifest.compatibility?.verified || "missing"}`);
    addCheck("dnd5e System", (manifest.relationships?.systems || []).some(s => s?.id === "dnd5e") || (manifest.systems || []).includes("dnd5e"),"dnd5e", "module declares dnd5e system");
    addCheck("Entrypoints", (manifest.esmodules || []).includes("scripts/the-first-relics.js") && (manifest.styles || []).includes("styles/the-first-relics.css"), "module assets", "script and stylesheet declared");
  } catch (err) {
    addCheck("Manifest Read", false, "NEEDS ATTENTION", err?.message || String(err));
  }

  try {
    const readme = await TFRFetchModuleText("README.md");
    const changelog = await TFRFetchModuleText("CHANGELOG.md");
    addCheck(
      "README Version",
      readme.includes(`v${TFR_VERSION}`) && (readme.includes(`The First Relics v${TFR_VERSION}`) || readme.includes(`The First Relics Framework v${TFR_VERSION}`)),
      "README",
      `expected v${TFR_VERSION}`
    );
    addCheck("CHANGELOG Version", changelog.includes(`## v${TFR_VERSION}`), "CHANGELOG", `expected v${TFR_VERSION}`);
  } catch (err) {
    addCheck("Docs Read", false, "NEEDS ATTENTION", err?.message || String(err));
  }

  const expectedApi = [
    "runReleaseCheck",
    "runReleaseCandidateCheck",
    "runPlaytestHealthCheck",
    "auditRelicQAMatrix",
    "auditRuntimeCoverage",
    "auditRelicCleanup",
    "auditFinalFormBonuses",
    "auditProgressiveAppearances",
    "syncAllInventoryStages",
    "createPlaytestLab",
    "useSelectedRelicAbility"
  ];
  const missingApi = expectedApi.filter(key => typeof (window.FirstRelics?.[key] ?? window.FirstRelics?.dev?.[key]) !== "function");
  addCheck("Public API", missingApi.length === 0, missingApi.length ? "NEEDS ATTENTION" : "READY", missingApi.length ? `missing: ${missingApi.join(", ")}` : `${expectedApi.length} exports ready`);

  const summary = {
    version: TFR_VERSION,
    checks: checks.length,
    issues: issues.length,
    status: issues.length ? "NEEDS ATTENTION" : "RELEASE READY"
  };

  console.log("========== THE FIRST RELICS RELEASE CHECK ==========");
  console.table(checks);
  console.table([summary]);
  if (issues.length) console.table(issues);
  if (issues.length) TFRNotifyWarn(TFRT("The First Relics Release Check: {issuesCount} issue(s). Check console.", { issuesCount: issues.length }));
  else TFRNotifyInfo(TFRT("The First Relics Release Check: RELEASE READY."));
  return { summary, checks, issues, playtest, stageSafetyRows, trueNameAudit, appearanceAudit, finalFormAudit };
}

export async function TFRAuditRelicCleanup() {
  const relics = await TFRLoadRelics();
  const rows = [];
  const issues = [];
  const placeholderPatterns = [
    /New relic is in playtesting status/i,
    /placeholder/i,
    /TODO|TBD/i,
    /The relic watches\./i,
    /The relic begins to respond\./i,
    /The relic tests the bearer\./i,
    /The relic accepts the bearer\./i,
    /Scholars disagree about this relic's true origin/i,
    /The relic remembers a failure from the First Age/i,
    /A quiet relic/i,
    /\bBA,\s*\d/i
  ];

  for (const relic of relics) {
    const text = JSON.stringify(relic);
    const relicIssues = [];
    const actives = relic.features?.actives || [];
    if (actives.length !== 4) relicIssues.push(`active count ${actives.length} != 4`);
    if (!relic.features?.avatar) relicIssues.push("missing avatar text");
    if (!relic.features?.signature) relicIssues.push("missing signature text");
    if (!relic.personality?.roleplayGuidance || relic.personality.roleplayGuidance.length < 80) relicIssues.push("roleplay guidance too short");
    if (!relic.lore?.origin || !relic.lore?.hiddenSorrow || !relic.lore?.knownRumor) relicIssues.push("incomplete lore");
    if (!relic.v1Checklist?.relicCleanup) relicIssues.push("relicCleanup checklist flag missing");
    for (const pattern of placeholderPatterns) {
      if (pattern.test(text)) relicIssues.push(`placeholder pattern: ${pattern.source}`);
    }

    const row = {
      relic: relic.name,
      trueName: relic.trueName?.name || "",
      virtue: relic.virtue || "",
      actives: actives.length,
      roleplayGuidance: relic.personality?.roleplayGuidance ? "ready" : "missing",
      lore: relic.lore?.origin && relic.lore?.hiddenSorrow && relic.lore?.knownRumor ? "ready" : "missing",
      relicCleanup: !!relic.v1Checklist?.relicCleanup,
      ok: relicIssues.length === 0,
      issues: relicIssues.join("; ")
    };
    if (relicIssues.length) issues.push({ relic: relic.name, issues: relicIssues.join("; ") });
    rows.push(row);
  }

  const summary = {
    relics: relics.length,
    cleaned: rows.filter(row => row.ok).length,
    issues: issues.length,
    status: issues.length ? "NEEDS ATTENTION" : "RELIC CLEANUP READY"
  };

  console.log("========== THE FIRST RELICS RELIC CLEANUP AUDIT ==========");
  console.table(rows);
  console.table([summary]);
  if (issues.length) console.table(issues);
  if (issues.length) TFRNotifyWarn(TFRT("The First Relics Relic Cleanup Audit: {issuesCount} issue(s). Check console.", { issuesCount: issues.length }));
  else TFRNotifyInfo(TFRT("The First Relics Relic Cleanup Audit passed."));
  return { summary, rows, issues };
}

export async function TFRAuditRelicQAMatrix() {
  const relics = await TFRLoadRelics();
  const rows = [];
  const issues = [];
  let nativeEffectRefs = 0;
  let nativeCovered = 0;
  let moduleCovered = 0;
  let manualReminder = 0;
  let manualOnly = 0;

  for (let index = 0; index < relics.length; index++) {
    const relic = relics[index];
    const item = TFRBuildItem(relic, "exalted", index + 1, true);
    const activities = item?.system?.activities || {};
    const itemEffectIds = new Set((item?.effects || []).map(effect => effect?._id).filter(Boolean));

    for (const slot of TFR_ACTIVITY_SLOTS) {
      const def = TFRGetAbilityDefinition(relic, slot);
      const activity = activities[slot];
      const spec = TFRRelicAbilityRuntimeSpec(relic.id, slot);
      const effectRefs = activity?.effects || [];
      const missingEffectRefs = effectRefs.filter(ref => !itemEffectIds.has(ref?._id));
      const coverage = [];
      if (def?.type === "damage") coverage.push("native damage");
      if (def?.type === "heal") coverage.push("native healing");
      if (def?.type === "save") coverage.push("native save");
      if (TFRRuntimeWorkCoveredByNativeEffects(spec)) coverage.push("native tray");
      else if (effectRefs.length) coverage.push("native refs");
      if (spec.teleport) coverage.push("module teleport");
      if (spec.removeSelf?.length || spec.removeTarget?.length || spec.tempHp) coverage.push("module helper");
      if (!coverage.length && spec.note) coverage.push("manual reminder");
      const runtimeCoverage = coverage.length ? coverage.join(" + ") : "manual/metadata";

      nativeEffectRefs += effectRefs.length;
      if (coverage.some(part => part.startsWith("native"))) nativeCovered++;
      if (coverage.some(part => part.startsWith("module"))) moduleCovered++;
      if (coverage.includes("manual reminder")) manualReminder++;
      if (runtimeCoverage === "manual/metadata") manualOnly++;
      const coverageKind = coverage.includes("manual reminder")
        ? "manualReminder"
        : runtimeCoverage === "manual/metadata"
          ? "manualOnly"
          : coverage.some(part => part.startsWith("module"))
            ? "module"
            : coverage.some(part => part.startsWith("native"))
              ? "native"
              : "metadata";

      const row = {
        relic: relic.name,
        slot,
        ability: def?.name || "",
        stage: TFRRequiredStageForSlot(slot),
        type: activity?.type || "",
        activation: activity?.activation?.type || "",
        target: activity?.target?.affects?.type || "",
        range: activity?.range?.units === "self" ? "self" : `${activity?.range?.value || 0} ${activity?.range?.units || ""}`.trim(),
        save: activity?.save?.ability || "",
        damage: (activity?.damage?.parts || []).map(part => `${part.number}d${part.denomination} ${part.types?.[0] || ""}`.trim()).join(", "),
        healing: activity?.healing ? `${activity.healing.number}d${activity.healing.denomination}` : "",
        effectRefs: effectRefs.length,
        coverageKind,
        runtimeCoverage,
        manualNote: coverageKind === "manualReminder" ? spec.note : "",
        ok: !!def && !!activity && missingEffectRefs.length === 0
      };

      if (!row.ok) issues.push({
        relic: relic.name,
        slot,
        issue: !def ? "missing definition" : !activity ? "missing activity" : `missing effect refs: ${missingEffectRefs.map(ref => ref?._id).join(", ")}`
      });

      rows.push(row);
    }
  }

  const summary = {
    relics: relics.length,
    activities: rows.length,
    nativeEffectRefs,
    nativeCovered,
    moduleCovered,
    manualReminder,
    manualOnly,
    issues: issues.length,
    status: issues.length ? "NEEDS ATTENTION" : "QA MATRIX READY"
  };

  console.log("========== THE FIRST RELICS QA MATRIX ==========");
  console.table(rows);
  console.table([summary]);
  if (issues.length) console.table(issues);
  if (issues.length) TFRNotifyWarn(TFRT("The First Relics QA Matrix: {issuesCount} issue(s). Check console.", { issuesCount: issues.length }));
  else TFRNotifyInfo(TFRT("The First Relics QA Matrix: {rowsCount} activities checked.", { rowsCount: rows.length }));
  return { summary, rows, issues };
}

