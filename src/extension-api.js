/**
 * What an add-on module may import from The First Relics.
 *
 *   import * as relics from "/modules/the-first-relics/src/extension-api.js";
 *
 * Import it at the top of the add-on's script, so everything is registered before Foundry's "init"
 * hook. Names exported here are kept stable; the other files in src/ may change between versions.
 *
 *   TFRRegisterRelic({ data, definition })   adds a relic (see src/relics/index.js)
 *   TFRRegisterMovedArt(from, to)            repoints item and effect images that used an old path
 *   TFR_SPELL_DAMAGE_PASSIVES                push { relicId, index, sourceClass, ability, flag, healing? }
 *   TFR_COMBAT_START_PASSIVES                push async (actor, combat) => {}
 *   TFR_SMOKE_SCENARIOS, TFRSmokeKinds       add live-test scenarios for hook-driven passives
 */
export { TFRT, TFR_MODULE_ID } from "./00-core.js";
export { TFRRegisterMovedArt } from "./04-items.js";
export { TFREscapeHtml } from "./08-affinity-events.js";
export { TFRApplyTempHp, TFRFeatureWithUses, TFRRegainFeatureUses, TFRRegainSpellSlot } from "./14-ability-runtime.js";
export {
  TFRActivePassiveItem,
  TFRIsResponsibleGM,
  TFRPassiveChat,
  TFRPassiveRelicBonus,
  TFRProficiency,
  TFR_COMBAT_START_PASSIVES,
  TFR_SPELL_DAMAGE_PASSIVES
} from "./27-passive-triggers.js";
export { TFRSmokeKinds, TFR_SMOKE_SCENARIOS } from "./28-smoke-test.js";
export { TFRRegisterRelic } from "./relics/index.js";
