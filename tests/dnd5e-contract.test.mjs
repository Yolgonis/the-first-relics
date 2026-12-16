import test from "node:test";
import assert from "node:assert/strict";
import "./foundry-stub.mjs";
import { TFRBaseChanges } from "../src/01-stages-and-text.js";
import { TFR_PASSIVE_EFFECTS } from "../src/04-items.js";
import { TFRAllRelicEffectChanges, TFRCheckDnd5eContract, TFR_DND5E_CONTRACT } from "../src/dnd5e-contract.js";
import { TFR_RELIC_DEFINITIONS } from "../src/relics/index.js";

const listed = new Set(TFR_DND5E_CONTRACT.map(entry => entry.path));

// A fake system that has exactly the listed fields, minus the ones named in `without`.
function environment({ without = [], classes = ["barbarian", "bard", "monk"], deadKeys = [] } = {}) {
  // Only item fields are in the fake schema, so actor fields are found on the sample actor.
  const has = (on, path) => on !== "actor" && !without.includes(path) && TFR_DND5E_CONTRACT.some(entry => entry.on === on && entry.path === path);
  const model = on => ({ schema: { getField: path => (has(on, `system.${path}`) ? {} : undefined) } });
  const actor = {};
  for (const entry of TFR_DND5E_CONTRACT.filter(candidate => candidate.on === "actor" && !candidate.effect && !without.includes(candidate.path))) {
    entry.path.split(".").reduce((target, key, index, keys) => (target[key] ??= index === keys.length - 1 ? 1 : {}), actor);
  }
  return {
    systemVersion: "test",
    actorModel: model("actor"),
    itemModels: Object.fromEntries(["equipment", "feat", "spell", "class", "subclass"].map(type => [type, model(`item:${type}`)])),
    sampleActor: actor,
    effectChanges: TFRAllRelicEffectChanges(),
    effectApplies: change => !deadKeys.includes(change.key),
    actorWithClass: identifier => (classes.includes(identifier) ? actor : null)
  };
}

test("a system with every listed field passes", () => {
  const result = TFRCheckDnd5eContract(environment());
  assert.equal(result.ok, true);
  assert.deepEqual(result.missing, []);
  assert.deepEqual(result.unchecked, []);
});

test("a renamed or removed field is reported with what it is used for", () => {
  const result = TFRCheckDnd5eContract(environment({ without: ["system.sourceItem", "system.attributes.prof"] }));
  assert.equal(result.ok, false);
  assert.deepEqual(result.missing.map(entry => entry.path).sort(), ["system.attributes.prof", "system.sourceItem"]);
  assert.ok(result.missing.every(entry => entry.use));
});

test("fields that need a class the world lacks are reported as unchecked, not missing", () => {
  const result = TFRCheckDnd5eContract(environment({ classes: ["barbarian"] }));
  assert.equal(result.ok, true);
  assert.deepEqual(result.unchecked.map(entry => entry.needsClass).sort(), ["bard", "monk"]);
});

test("every Active Effect key the relics use is in the contract", () => {
  const context = { bonus: 3, add: "ADD", upgrade: "UPGRADE", override: "OVERRIDE", custom: "CUSTOM" };
  const keys = new Set(TFRBaseChanges({ bonus: 1 }).map(change => change.key));
  for (const passives of Object.values(TFR_PASSIVE_EFFECTS)) {
    for (const passive of Object.values(passives)) for (const [key] of passive.changes) keys.add(key);
  }
  for (const definition of Object.values(TFR_RELIC_DEFINITIONS)) {
    for (const changes of Object.values(definition.abilityEffects(context))) for (const change of changes) keys.add(change.key);
  }
  const unlisted = [...keys].filter(key => key.startsWith("system.") && !listed.has(key)).sort();
  assert.deepEqual(unlisted, [], "add these to TFR_DND5E_CONTRACT in src/dnd5e-contract.js");
});

test("contract entries are well formed and unique", () => {
  for (const entry of TFR_DND5E_CONTRACT) {
    assert.match(entry.on, /^(actor|item:(equipment|feat|spell|class|subclass))$/, entry.path);
    assert.match(entry.path, /^system\.[\w.-]+$/, entry.path);
    assert.ok(entry.use, `${entry.path}: say what it is used for`);
    if (entry.needsClass) assert.equal(entry.on, "actor", `${entry.path}: only actor fields need a class`);
  }
  const keys = TFR_DND5E_CONTRACT.map(entry => `${entry.on} ${entry.path}`);
  assert.equal(new Set(keys).size, keys.length);
});

test("an effect key that stops changing the actor is reported with the relic that uses it", () => {
  const result = TFRCheckDnd5eContract(environment({ deadKeys: ["system.attributes.movement.speeds.fly"] }));
  assert.equal(result.ok, false);
  assert.ok(result.ineffective.length >= 2, "flight speeds of 30 and 40 feet");
  assert.ok(result.ineffective.every(change => change.key === "system.attributes.movement.speeds.fly"));
  const sources = result.ineffective.map(change => change.source).join(", ");
  for (const relicId of ["girdle_unbroken avatar", "chains_patron avatar", "cloak_shadowfell avatar"]) assert.ok(sources.includes(relicId), relicId);
});

test("every relic effect change is collected once with its source", () => {
  const changes = TFRAllRelicEffectChanges();
  assert.ok(changes.length > 50);
  assert.ok(changes.every(change => change.key.startsWith("system.") && change.value !== "" && change.source));
  assert.ok(changes.some(change => change.source === "universal relic bonus"));
  assert.ok(changes.some(change => change.key === "system.attributes.concentration.roll.bonus" && change.source.startsWith("mantle_first_seer")));
  assert.ok(!changes.some(change => change.value.includes("{bonus}")));
});
