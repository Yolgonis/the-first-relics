/**
 * The dnd5e data this module depends on, in one place.
 *
 * Every actor or item field the module reads, writes or targets with an Active Effect is listed
 * here. TFRCheckDnd5eContract() compares the list with the installed system, so a dnd5e update
 * that renames or removes a field is reported to the GM when the world loads instead of silently
 * switching a feature off. When code starts using a new system field, add it here; a test checks
 * that every Active Effect key in the relic definitions is listed.
 */

import { TFRT } from "./00-core.js";
import { TFRBaseChanges, TFRMode } from "./01-stages-and-text.js";
import { TFR_PASSIVE_EFFECTS } from "./04-items.js";
import { TFR_RELIC_DEFINITIONS } from "./relics/index.js";

/** The dnd5e version this list was last checked against in a live world. */
export const TFR_DND5E_VERIFIED = "6.1.2";

const actorEffectKeys = [
  "system.attributes.ac.bonus",
  "system.attributes.init.roll.bonus",
  "system.attributes.movement.speeds.fly",
  "system.attributes.movement.hover",
  "system.attributes.movement.speeds.walk",
  "system.attributes.movement.speeds.climb",
  "system.attributes.senses.ranges.truesight",
  "system.attributes.death.roll.mode",
  "system.attributes.concentration.roll.bonus",
  "system.abilities.con.save.roll.bonus",
  "system.bonuses.spell.dc",
  "system.traits.dr.value",
  "system.traits.ci.value",
  "system.rolls.ability.save.bonus",
  "system.rolls.ability.check.bonus",
  ...["mwak", "rwak", "msak", "rsak"].flatMap(type => [`system.rolls.attack.${type}.bonus`, `system.rolls.damage.${type}.bonus`])
];

/**
 * `on` is "actor" or "item:<type>". Actor fields are looked up in the schema and, failing that,
 * on a prepared actor, because dnd5e computes some of them. `needsClass` names the class an actor
 * must have for a field to exist. `effect` entries are Active Effect targets: those are not looked
 * up but tried, by applying every relic effect to a throwaway actor (see TFRAllRelicEffectChanges).
 */
export const TFR_DND5E_CONTRACT = [
  ...actorEffectKeys.map(path => ({ on: "actor", path, effect: true, use: "Active Effect target" })),
  { on: "actor", path: "system.attributes.hp.value", use: "0 hit point passives" },
  { on: "actor", path: "system.attributes.hp.temp", use: "temporary hit points" },
  { on: "actor", path: "system.spells.spell1.value", use: "spell slot recovery" },
  { on: "actor", path: "system.spells.pact.value", use: "Pact Magic slot recovery" },
  { on: "actor", path: "system.attributes.prof", use: "proficiency bonus" },
  { on: "actor", path: "system.abilities.int.mod", use: "ability modifiers" },
  { on: "actor", path: "system.scale.barbarian.rage-damage.value", needsClass: "barbarian", use: "Thunderous Fury (Girdle of the Unbroken)" },
  { on: "actor", path: "system.scale.bard.inspiration.faces", needsClass: "bard", use: "Resounding Chord (Lyre of the First Song)" },
  { on: "actor", path: "system.scale.monk.die", needsClass: "monk", use: "Martial Arts die damage (Bands of the Inner Dragon)" },

  { on: "item:equipment", path: "system.attunement", use: "class-restricted attunement" },
  { on: "item:equipment", path: "system.attuned", use: "class-restricted attunement" },
  { on: "item:equipment", path: "system.equipped", use: "passive features" },
  { on: "item:equipment", path: "system.uses.spent", use: "relic charges" },
  { on: "item:equipment", path: "system.uses.max", use: "relic charges" },
  { on: "item:equipment", path: "system.uses.recovery", use: "relic charges" },
  { on: "item:equipment", path: "system.activities", use: "relic abilities" },
  { on: "item:equipment", path: "system.description.value", use: "relic description" },
  { on: "item:equipment", path: "system.identifier", use: "relic identity" },

  { on: "item:feat", path: "system.identifier", use: "finding class features" },
  { on: "item:feat", path: "system.uses.spent", use: "class feature uses" },
  { on: "item:feat", path: "system.uses.max", use: "class feature uses" },

  { on: "item:spell", path: "system.sourceItem", use: "class spell damage passives" },
  { on: "item:spell", path: "system.level", use: "spell level" },
  { on: "item:spell", path: "system.method", use: "Pact Magic spells" },
  { on: "item:spell", path: "system.identifier", use: "Hunter's Mark, Divine Smite, Eldritch Blast" },

  { on: "item:class", path: "system.identifier", use: "class-restricted attunement" },
  { on: "item:class", path: "system.levels", use: "class level" },
  { on: "item:subclass", path: "system.identifier", use: "subclass spells" },
  { on: "item:subclass", path: "system.classIdentifier", use: "subclass spells" }
];

const read = (object, path) => path.split(".").reduce((value, key) => value?.[key], object);

/**
 * Every Active Effect change the relics can apply to an actor: the universal relic bonus, the
 * always-on passives and the ability effects, with a sample relic bonus of 3.
 * Each is { key, mode, value, source }.
 */
export function TFRAllRelicEffectChanges() {
  const bonus = 3;
  const changes = new Map();
  const add = (key, mode, value, source) => {
    if (!String(key).startsWith("system.")) return;
    const id = `${key}|${mode}|${value}`;
    // The same change used by several relics is tried once and names all of them.
    if (changes.has(id)) changes.get(id).source += `, ${source}`;
    else changes.set(id, { key, mode, value: String(value), source });
  };
  for (const change of TFRBaseChanges({ bonus })) add(change.key, change.mode, change.value, "universal relic bonus");
  for (const [relicId, passives] of Object.entries(TFR_PASSIVE_EFFECTS)) {
    for (const [index, passive] of Object.entries(passives)) {
      for (const [key, mode, value] of passive.changes) add(key, TFRMode(mode), String(value).replace("{bonus}", bonus), `${relicId} passive ${Number(index) + 1}`);
    }
  }
  const context = { bonus, add: TFRMode("ADD"), upgrade: TFRMode("UPGRADE"), override: TFRMode("OVERRIDE"), custom: TFRMode("CUSTOM") };
  for (const [relicId, definition] of Object.entries(TFR_RELIC_DEFINITIONS)) {
    for (const [slot, list] of Object.entries(definition.abilityEffects(context))) {
      for (const change of list) add(change.key, change.mode, change.value, `${relicId} ${slot}`);
    }
  }
  return [...changes.values()];
}

/**
 * Compares the contract with the installed system. `environment` supplies the data models, sample
 * actors and an effect tester (the live ones by default) so the check can also run in tests.
 * Returns { ok, system, verified, missing: [entry], ineffective: [change], unchecked: [entry] }.
 */
export function TFRCheckDnd5eContract(environment = TFRLiveContractEnvironment()) {
  const missing = [];
  const unchecked = [];
  for (const entry of TFR_DND5E_CONTRACT) {
    if (entry.effect) continue;
    const [kind, type] = entry.on.split(":");
    const fieldPath = entry.path.replace(/^system\./, "");
    if (kind === "actor") {
      const actor = entry.needsClass ? environment.actorWithClass?.(entry.needsClass) : environment.sampleActor;
      const inSchema = !entry.needsClass && !!environment.actorModel?.schema?.getField?.(fieldPath);
      if (inSchema) continue;
      if (!actor) unchecked.push(entry);
      else if (read(actor, entry.path) === undefined) missing.push(entry);
      continue;
    }
    const model = environment.itemModels?.[type];
    if (!model?.schema?.getField) unchecked.push(entry);
    else if (!model.schema.getField(fieldPath)) missing.push(entry);
  }
  const ineffective = environment.effectApplies
    ? (environment.effectChanges || []).filter(change => !environment.effectApplies(change))
    : [];
  return {
    ok: !missing.length && !ineffective.length,
    system: environment.systemVersion || "",
    verified: TFR_DND5E_VERIFIED,
    missing,
    ineffective,
    unchecked
  };
}

function TFRLiveContractEnvironment() {
  let sampleActor = null;
  try {
    sampleActor = new CONFIG.Actor.documentClass({ name: "The First Relics compatibility check", type: "character" });
  } catch (error) {
    console.warn("The First Relics | Could not prepare a sample actor for the compatibility check.", error);
  }
  return {
    systemVersion: game.system?.version,
    actorModel: CONFIG.Actor?.dataModels?.character,
    itemModels: CONFIG.Item?.dataModels,
    sampleActor,
    effectChanges: TFRAllRelicEffectChanges(),
    effectApplies: change => TFREffectChangesValue(change, sampleActor),
    actorWithClass: identifier => game.actors?.find?.(actor => actor.type === "character" && actor.classes?.[identifier]) || null
  };
}

/** True when applying the change to a throwaway actor alters the value at its key. */
function TFREffectChangesValue(change, baseline) {
  const show = value => (value instanceof Set ? [...value].sort().join(",") : JSON.stringify(value));
  try {
    const actor = new CONFIG.Actor.documentClass({
      name: "The First Relics compatibility check",
      type: "character",
      effects: [{ name: "check", changes: [{ key: change.key, mode: change.mode, value: change.value, priority: 20 }] }]
    });
    return show(read(actor, change.key)) !== show(read(baseline, change.key));
  } catch (error) {
    return false;
  }
}

/**
 * Runs the check and reports it: a console table always, and a warning to the GM when a field
 * this version relies on is missing. Returns the result.
 */
export function TFRReportDnd5eCompatibility({ notify = true } = {}) {
  const result = TFRCheckDnd5eContract();
  const row = entry => ({ on: entry.on, field: entry.path, usedFor: entry.use });
  const problems = result.missing.length + result.ineffective.length;
  if (problems) {
    console.warn(`The First Relics | dnd5e ${result.system}: ${problems} field(s) this version relies on are missing or no longer take effects. The features that use them will not work until the module is updated.`);
    if (result.missing.length) console.table(result.missing.map(row));
    if (result.ineffective.length) console.table(result.ineffective.map(change => ({ effectKey: change.key, value: change.value, usedBy: change.source })));
    if (notify && game.user?.isGM) {
      ui.notifications?.warn?.(TFRT("The First Relics: dnd5e {system} no longer has {count} field(s) this version relies on (last checked with dnd5e {verified}). Some relic features will not work. Run FirstRelics.checkCompatibility() for the list.", { system: result.system, count: problems, verified: result.verified }), { permanent: true });
    }
  } else {
    console.log(`The First Relics | dnd5e ${result.system}: the system fields this version relies on are present and all ${TFRAllRelicEffectChanges().length} relic effect changes apply.`);
  }
  if (result.unchecked.length) {
    console.log(`The First Relics | ${result.unchecked.length} field(s) could not be checked (they need a character of a class this world does not have):`);
    console.table(result.unchecked.map(row));
  }
  return result;
}
