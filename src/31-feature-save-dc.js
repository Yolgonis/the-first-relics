// The Universal Relic Bonus on the save DCs of the bearer's own features.
//
// dnd5e already adds `system.bonuses.spell.dc` to every DC it calculates from an ability (spells,
// and features set to "Wisdom", "Spellcasting" and so on). Features whose DC is written as a formula
// (the 2024 Monk's Elemental Strikes, Grapple and Shove on Unarmed Strike, many class features)
// never see that bonus. This part adds it when the save activity's final data is prepared, so the
// sheet, the chat card and any module reading `save.dc.value` agree.
import "./30-quick-award.js"; // keeps the original load order
import { TFR_MODULE_ID } from "./00-core.js";
import { TFRRelicBonusEffect } from "./04-items.js";
import { TFRItemRelicBonus } from "./27-passive-triggers.js";

const TFR_PATCHED = Symbol.for("the-first-relics.featureSaveDc");

/** The sum of the Universal Relic Bonuses of the relics an actor carries that are active right now. */
export function TFRActorRelicBonus(actor) {
  let total = 0;
  for (const item of actor?.items || []) {
    if (!item.getFlag?.(TFR_MODULE_ID, "relicId")) continue;
    const effect = TFRRelicBonusEffect(item);
    if (!effect || effect.disabled || effect.isSuppressed) continue;
    total += TFRItemRelicBonus(item);
  }
  return total;
}

/**
 * The relic bonus a save activity is still missing: only for a DC the bearer's feature works out
 * from their own numbers with a formula. Zero for spells and ability-based DCs (dnd5e adds the
 * bonus itself), for a relic's own abilities (their formula contains it) and for fixed DCs such as
 * a magic item's "15".
 */
export function TFRFeatureSaveDcBonus(activity) {
  const item = activity?.item;
  const dc = activity?.save?.dc;
  if (!item || !dc || !activity.actor) return 0;
  if (dc.calculation || item.type === "spell") return 0;
  if (item.getFlag?.(TFR_MODULE_ID, "relicId")) return 0;
  const formula = String(dc.formula || "");
  if (!formula.includes("@")) return 0;
  // "@abilities.wis.dc" and "@attributes.spell.dc" are DCs dnd5e has already added the bonus to.
  if (/@(abilities\.\w+\.dc|attributes\.spell\.?dc)\b/.test(formula)) return 0;
  if (!Number.isFinite(dc.value)) return 0;
  return TFRActorRelicBonus(activity.actor);
}

function TFRApplyFeatureSaveDc(activity) {
  const bonus = TFRFeatureSaveDcBonus(activity);
  if (!bonus) return;
  activity.save.dc.value += bonus;
  if (activity.labels) activity.labels.save = game.i18n.format("DND5E.SaveDC", { dc: activity.save.dc.value, ability: "" });
}

/**
 * Wraps prepareFinalData of every activity type that has a save DC. Safe to call again: a class is
 * wrapped once, and a class that inherits a wrapped one is left alone.
 */
export function TFRPatchFeatureSaveDc() {
  let patched = 0;
  for (const config of Object.values(CONFIG.DND5E?.activityTypes || {})) {
    const proto = config?.documentClass?.prototype;
    if (!proto || proto[TFR_PATCHED] || typeof proto.prepareFinalData !== "function") continue;
    if (!config.documentClass.schema?.getField?.("save.dc")) continue;
    const original = proto.prepareFinalData;
    proto.prepareFinalData = function (...args) {
      const result = original.apply(this, args);
      try { TFRApplyFeatureSaveDc(this); } catch (error) { console.warn("The First Relics | Could not add the relic bonus to a feature save DC.", error); }
      return result;
    };
    proto[TFR_PATCHED] = true;
    patched += 1;
  }
  return patched;
}

Hooks.once("init", TFRPatchFeatureSaveDc);
Hooks.once("setup", TFRPatchFeatureSaveDc);
Hooks.once("ready", () => {
  TFRPatchFeatureSaveDc();
  const wrapped = Object.values(CONFIG.DND5E?.activityTypes || {}).some(config => config?.documentClass?.prototype?.[TFR_PATCHED]);
  if (!wrapped) console.warn("The First Relics | No save activity type was found in this dnd5e version: feature save DCs written as a formula do not get the Universal Relic Bonus.");
  // Actors are prepared before a module can be sure every activity type is registered.
  for (const actor of game.actors?.contents || []) {
    if (actor.items?.some?.(item => item.getFlag?.(TFR_MODULE_ID, "relicId"))) actor.reset();
  }
});
