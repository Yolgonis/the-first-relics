// The supported macro API: `FirstRelics.<name>`. These names keep working across 1.x versions.
// Everything else the module exposes lives under `FirstRelics.dev`: audits, one-off migrations
// and maintenance helpers that may change or disappear in any version.
export const TFR_PUBLIC_API = [
  // Windows
  "openDashboard", "openControlPanel", "openJournal", "quickAward", "sessionSummary",
  // Relic progress
  "loadRelics", "getRelicState", "setRelicAffinity", "adjustRelicAffinity", "applyAffinityEvent",
  "award", "undoLastAward", "setRequirement", "unlockMemory", "sendDream", "addTimeline", "speak",
  // World content
  "createAll", "createRelics", "createJournal", "syncStageImages",
  // Backups
  "exportProgress", "importProgress", "listProgressBackups", "restoreProgressBackup",
  // Abilities and attunement
  "useRelicAbility", "useSelectedRelicAbility", "passiveStatus", "refuseAttunement", "allowAttunement",
  // Checks
  "runDiagnostics", "runSmokeTest", "checkCompatibility"
];

/** Splits everything the module exposes into the supported API and `dev`. */
export function TFRSplitApi(all, version) {
  const api = { version, dev: {} };
  for (const [name, value] of Object.entries(all)) (TFR_PUBLIC_API.includes(name) ? api : api.dev)[name] = value;
  return api;
}
