import test from "node:test";
import assert from "node:assert/strict";
import { stub } from "./foundry-stub.mjs";
import {
  TFRAddBorrowedPower,
  TFRAddCrownedSmite,
  TFRAddDeepenedShadows,
  TFRAddHealingGiven,
  TFRAddHealingReceived,
  TFRAddSpellDamagePassive,
  TFRHuntersMarkDamage,
  TFRItemRelicBonus,
  TFRPassiveActive,
  TFRPassiveStatus,
  TFRPreventDropToZero,
  TFRPrimalHideDamage,
  TFRReduceRagingDamage,
  TFRRestlessWorkshopFeature,
  TFRSpellSourceClass,
  TFRUnbrokenMark
} from "../src/27-passive-triggers.js";

const MODULE = "the-first-relics";
const read = (object, path) => path.split(".").reduce((value, key) => value?.[key], object);

/** A relic item as the triggers see it: flags, equipped/attuned state and the relic bonus effect. */
function relicItem(relicId, { stage = "exalted", bonus = 3, equipped = true, attuned = true, effect = {}, flags = {} } = {}) {
  const item = {
    name: relicId,
    isOwner: true,
    flags: { [MODULE]: { relicId, stage, ...flags } },
    system: { equipped, attunement: "required", attuned },
    effects: [{
      flags: { [MODULE]: { relicBonus: true } },
      changes: [{ key: "system.attributes.ac.bonus", value: `+${bonus}` }],
      disabled: false, isSuppressed: false, ...effect
    }],
    getFlag: (scope, key) => read(item.flags[scope], key),
    setFlag: async (scope, key, value) => {
      const path = key.split(".");
      const last = path.pop();
      path.reduce((target, part) => (target[part] ??= {}), (item.flags[scope] ??= {}))[last] = value;
    }
  };
  return item;
}

function actor(items = [], { effects = [], system = {}, flags = {} } = {}) {
  return {
    documentName: "Actor", name: "Bearer", uuid: `Actor.${Math.random()}`, isOwner: true, items,
    system: { attributes: { hp: { value: 20 }, prof: 4 }, abilities: {}, traits: { dr: { value: new Set() } }, ...system },
    getFlag: (_scope, key) => flags[key],
    allApplicableEffects: () => effects
  };
}

const rage = { name: "Rage", disabled: false, isSuppressed: false };
const damageRoll = (subject, parts) => ({ subject, rolls: [{ parts: [...parts] }] });
const spell = (identifier, sourceClass = "") => ({ type: "spell", system: { identifier, sourceClass, level: 1 } });

test.beforeEach(() => {
  game.combat = null;
  game.combats = [];
  canvas.tokens = { placeables: [] };
  CONFIG.DND5E = { healingTypes: { healing: {}, temphp: {} } };
  globalThis.ChatMessage = stub();
});

test("a passive is active only when unlocked, equipped, attuned and not suppressed", () => {
  assert.equal(TFRPassiveActive(relicItem("aegis_dawn", { stage: "dormant" }), 1), true);
  assert.equal(TFRPassiveActive(relicItem("aegis_dawn", { stage: "dormant" }), 2), false, "third passive needs Awakened");
  assert.equal(TFRPassiveActive(relicItem("aegis_dawn", { stage: "awakened" }), 2), true);
  assert.equal(TFRPassiveActive(relicItem("aegis_dawn", { stage: "awakened" }), 3), false, "fourth passive needs Exalted");
  assert.equal(TFRPassiveActive(relicItem("aegis_dawn", { effect: { isSuppressed: true } }), 0), false, "suppressed by dnd5e");
  assert.equal(TFRPassiveActive(relicItem("aegis_dawn", { effect: { disabled: true } }), 0), false);
  assert.equal(TFRPassiveActive(relicItem("aegis_dawn", { flags: { refusesAttunement: true } }), 0), false, "relic refuses attunement");
  assert.equal(TFRPassiveActive({ getFlag: () => undefined }, 0), false, "not a relic");

  const noEffect = relicItem("aegis_dawn", { attuned: false });
  noEffect.effects = [];
  assert.equal(TFRPassiveActive(noEffect, 0), false, "without the bonus effect, attunement decides");
  noEffect.system.attuned = true;
  assert.equal(TFRPassiveActive(noEffect, 0), true);
});

test("the relic bonus is read from the bonus effect", () => {
  assert.equal(TFRItemRelicBonus(relicItem("aegis_dawn", { bonus: 5 })), 5);
  assert.equal(TFRItemRelicBonus({ effects: [] }), 1);
});

test("Aegis of Dawn keeps its bearer at 1 hit point once per long rest", async () => {
  const aegis = relicItem("aegis_dawn");
  const bearer = actor([aegis]);
  const changes = { "system.attributes.hp.value": 0 };
  TFRPreventDropToZero(bearer, changes, {});
  assert.equal(changes["system.attributes.hp.value"], 1);
  await new Promise(resolve => setTimeout(resolve, 20));
  assert.equal(aegis.getFlag(MODULE, "passiveUses.p3"), true, "the use is recorded");

  const again = { "system.attributes.hp.value": 0 };
  TFRPreventDropToZero(bearer, again, {});
  assert.equal(again["system.attributes.hp.value"], 0, "already used this rest");
});

test("the 0 hit point save ignores updates that do not drop a living bearer to 0", () => {
  const cases = [
    [{ "system.attributes.hp.value": 5 }, {}, 20, 5, "still above 0"],
    [{ "system.attributes.hp.value": 0 }, { tfrPassive: true }, 20, 0, "the module's own update"],
    [{ "system.attributes.hp.value": 0 }, {}, 0, 0, "already at 0"]
  ];
  for (const [changes, options, current, expected, label] of cases) {
    const bearer = actor([relicItem("aegis_dawn")], { system: { attributes: { hp: { value: current } } } });
    TFRPreventDropToZero(bearer, changes, options);
    assert.equal(changes["system.attributes.hp.value"], expected, label);
  }
  const dormant = { "system.attributes.hp.value": 0 };
  TFRPreventDropToZero(actor([relicItem("aegis_dawn", { stage: "awakened" })]), dormant, {});
  assert.equal(dormant["system.attributes.hp.value"], 0, "the passive is not unlocked before Exalted");
});

test("Hunter's Mark damage: Marked Quarry steps the die, the avatar doubles it, the signature maximizes it", () => {
  const mark = (owner, parts) => {
    const config = damageRoll({ type: "damage", item: spell("hunters-mark"), actor: owner }, parts);
    TFRHuntersMarkDamage(config);
    return config.rolls[0].parts;
  };
  const cloak = () => relicItem("cloak_feywilds", { bonus: 2 });
  assert.deepEqual(mark(actor([cloak()]), ["1d6"]), ["1d8"]);
  assert.deepEqual(mark(actor([cloak()]), ["1d10"]), ["1d10", "2"], "at d10 the relic bonus is added instead");
  assert.deepEqual(mark(actor([cloak()], { flags: { cloakTwinMark: true } }), ["1d6"]), ["2d8"]);
  assert.deepEqual(mark(actor([cloak()], { flags: { cloakTwinMark: true, cloakMaxMark: true } }), ["1d6"]), ["16"]);
  assert.deepEqual(mark(actor([relicItem("cloak_feywilds", { stage: "dormant" })]), ["1d6"]), ["1d6"], "Marked Quarry needs Awakened");
  assert.deepEqual(mark(actor([]), ["1d6"]), ["1d6"]);

  const other = damageRoll({ type: "damage", item: spell("fire-bolt"), actor: actor([cloak()]) }, ["1d10"]);
  TFRHuntersMarkDamage(other);
  assert.deepEqual(other.rolls[0].parts, ["1d10"], "other spells are untouched");
});

test("Unbroken Mark removes concentration from Hunter's Mark only", () => {
  const bearer = actor([relicItem("cloak_feywilds", { stage: "dormant" })]);
  const usage = () => ({ concentration: { begin: true, end: "old" } });
  const marked = usage();
  TFRUnbrokenMark({ item: spell("hunters-mark"), actor: bearer }, marked);
  assert.deepEqual(marked.concentration, { begin: false, end: null });
  const other = usage();
  TFRUnbrokenMark({ item: spell("hex"), actor: bearer }, other);
  assert.deepEqual(other.concentration, { begin: true, end: "old" });
  const noRelic = usage();
  TFRUnbrokenMark({ item: spell("hunters-mark"), actor: actor([]) }, noRelic);
  assert.equal(noRelic.concentration.begin, true);
});

test("damage riders add their dice only to the matching feature", () => {
  const crown = actor([relicItem("crown_conqueror", { bonus: 2 })]);
  const smite = damageRoll({ type: "damage", item: spell("divine-smite"), actor: crown }, ["2d8"]);
  TFRAddCrownedSmite(smite);
  assert.deepEqual(smite.rolls[0].parts, ["2d8", "1d8[radiant] + 2"]);
  const notSmite = damageRoll({ type: "damage", item: spell("searing-smite"), actor: crown }, ["2d8"]);
  TFRAddCrownedSmite(notSmite);
  assert.deepEqual(notSmite.rolls[0].parts, ["2d8"]);

  const veil = actor([relicItem("cloak_shadowfell")]);
  const sneak = damageRoll({ type: "damage", item: { system: { identifier: "sneak-attack" } }, actor: veil }, ["3d6"]);
  TFRAddDeepenedShadows(sneak);
  assert.deepEqual(sneak.rolls[0].parts, ["3d6", "1d6"]);

  const chains = actor([relicItem("chains_patron", { bonus: 3 })]);
  const blast = damageRoll({ type: "damage", item: spell("eldritch-blast"), actor: chains }, ["1d10"]);
  TFRAddBorrowedPower(blast);
  assert.deepEqual(blast.rolls[0].parts, ["1d10", "3"]);
  const wizardSpell = damageRoll({ type: "damage", item: spell("fire-bolt", "wizard"), actor: chains }, ["1d10"]);
  TFRAddBorrowedPower(wizardSpell);
  assert.deepEqual(wizardSpell.rolls[0].parts, ["1d10"]);
});

test("class spell damage passives add the ability modifier and relic bonus to that class's spells", () => {
  const seer = actor([relicItem("mantle_first_seer", { bonus: 3 })], { system: { abilities: { int: { mod: 4 } } } });
  const bolt = damageRoll({ type: "damage", item: spell("fire-bolt", "wizard"), actor: seer }, ["1d10"]);
  TFRAddSpellDamagePassive(bolt);
  assert.deepEqual(bolt.rolls[0].parts, ["1d10", "7"]);

  const clericSpell = damageRoll({ type: "damage", item: spell("sacred-flame", "cleric"), actor: seer }, ["1d8"]);
  TFRAddSpellDamagePassive(clericSpell);
  assert.deepEqual(clericSpell.rolls[0].parts, ["1d8"], "another class's spell");

  const heal = damageRoll({ type: "heal", item: spell("cure-wounds", "wizard"), actor: seer }, ["2d8"]);
  TFRAddSpellDamagePassive(heal);
  assert.deepEqual(heal.rolls[0].parts, ["2d8"], "healing is not damage");

  const weak = actor([relicItem("mantle_first_seer", { bonus: 3 })], { system: { abilities: { int: { mod: -1 } } } });
  const weakBolt = damageRoll({ type: "damage", item: spell("fire-bolt", "wizard"), actor: weak }, ["1d10"]);
  TFRAddSpellDamagePassive(weakBolt);
  assert.deepEqual(weakBolt.rolls[0].parts, ["1d10", "3"], "a negative modifier does not reduce the bonus");
});

test("class spell damage passives apply once per turn in combat", () => {
  const mantle = relicItem("mantle_first_seer", { bonus: 3 });
  const seer = actor([mantle], { system: { abilities: { int: { mod: 2 } } } });
  game.combat = { id: "c1", round: 2, turn: 0, started: true, combatants: [{ actor: seer }] };
  const cast = () => {
    const config = damageRoll({ type: "damage", item: spell("fire-bolt", "wizard"), actor: seer }, ["1d10"]);
    TFRAddSpellDamagePassive(config);
    return config.rolls[0].parts;
  };
  assert.deepEqual(cast(), ["1d10", "5"]);
  assert.equal(mantle.getFlag(MODULE, "arcaneEdgeTurn"), "c1:2:0");
  assert.deepEqual(cast(), ["1d10"], "second spell in the same turn");
  game.combat.turn = 1;
  assert.deepEqual(cast(), ["1d10", "5"], "next turn");
});

test("healing passives add the proficiency bonus", () => {
  const saint = actor([relicItem("vestments_first_saint")]);
  const cure = damageRoll({ type: "heal", healing: { types: new Set(["healing"]) }, actor: saint }, ["2d8"]);
  TFRAddHealingGiven(cure);
  assert.deepEqual(cure.rolls[0].parts, ["2d8", "4"]);
  const temp = damageRoll({ type: "heal", healing: { types: new Set(["temphp"]) }, actor: saint }, ["5"]);
  TFRAddHealingGiven(temp);
  assert.deepEqual(temp.rolls[0].parts, ["5"], "temporary hit points are not healing");

  const druid = actor([relicItem("heart_yggdrasil")]);
  const received = [{ type: "healing", value: 6 }, { type: "fire", value: 3 }];
  TFRAddHealingReceived(druid, received);
  assert.deepEqual(received, [{ type: "healing", value: 10 }, { type: "fire", value: 3 }]);
});

test("Primal Hide halves unresisted elemental damage while raging", () => {
  const girdle = () => relicItem("girdle_unbroken");
  const hit = () => [{ type: "fire", value: 9 }, { type: "slashing", value: 8 }, { type: "cold", value: 6 }];

  const raging = actor([girdle()], { effects: [rage], system: { traits: { dr: { value: new Set(["cold"]) } } } });
  const damages = hit();
  TFRPrimalHideDamage(raging, damages);
  assert.deepEqual(damages.map(d => d.value), [4, 8, 6], "fire halved, slashing and resisted cold untouched");

  const calm = hit();
  TFRPrimalHideDamage(actor([girdle()]), calm);
  assert.deepEqual(calm.map(d => d.value), [9, 8, 6], "not raging");
});

test("Will Before Wound reduces the largest damage by the relic bonus, never healing", () => {
  const bearer = actor([relicItem("girdle_unbroken", { bonus: 3 })], { effects: [rage] });
  const damages = [{ type: "healing", value: 20 }, { type: "fire", value: 2 }, { type: "slashing", value: 10 }];
  TFRReduceRagingDamage(bearer, damages);
  assert.deepEqual(damages.map(d => d.value), [20, 2, 7]);

  const small = [{ type: "fire", value: 1 }, { type: "slashing", value: 1 }];
  TFRReduceRagingDamage(bearer, small);
  assert.deepEqual(small.map(d => d.value), [0, 0], "the reduction carries over and never goes below 0");

  const calm = [{ type: "slashing", value: 10 }];
  TFRReduceRagingDamage(actor([relicItem("girdle_unbroken")]), calm);
  assert.deepEqual(calm, [{ type: "slashing", value: 10 }], "not raging");
});

test("the passive status diagnostic reports every passive of every relic item", () => {
  const item = relicItem("aegis_dawn", { stage: "awakened", flags: { passiveUses: { p1: true } } });
  const status = TFRPassiveStatus(actor([item, { getFlag: () => undefined }], { effects: [rage] }));
  assert.deepEqual(status.map(row => [row.passive, row.unlocked, row.active, row.usedThisRest]), [
    [0, true, true, false], [1, true, true, true], [2, true, true, false], [3, false, false, false]
  ]);
  assert.ok(status.every(row => row.raging));
});

test("Arcane Calibration adds to Artificer spell damage and healing", () => {
  const maker = () => actor([relicItem("gauntlet_first_maker", { bonus: 3 })], { system: { abilities: { int: { mod: 4 } } } });
  const bolt = damageRoll({ type: "damage", item: spell("fire-bolt", "artificer"), actor: maker() }, ["1d10"]);
  TFRAddSpellDamagePassive(bolt);
  assert.deepEqual(bolt.rolls[0].parts, ["1d10", "7"]);
  const cure = damageRoll({ type: "heal", item: spell("cure-wounds", "artificer"), actor: maker() }, ["2d8"]);
  TFRAddSpellDamagePassive(cure);
  assert.deepEqual(cure.rolls[0].parts, ["2d8", "7"], "healing counts for the Gauntlet");
  const awakened = actor([relicItem("gauntlet_first_maker", { stage: "awakened" })], { system: { abilities: { int: { mod: 4 } } } });
  const early = damageRoll({ type: "damage", item: spell("fire-bolt", "artificer"), actor: awakened }, ["1d10"]);
  TFRAddSpellDamagePassive(early);
  assert.deepEqual(early.rolls[0].parts, ["1d10"], "the fourth passive needs Exalted");
});

test("Restless Workshop restores Flash of Genius only when it is empty, otherwise Tinker's Magic", () => {
  const feature = (identifier, spent, max) => ({ system: { identifier, uses: { spent, max } } });
  const bearer = (...items) => ({ items });
  assert.equal(TFRRestlessWorkshopFeature(bearer(feature("tinkers-magic", 2, 4), feature("flash-of-genius", 4, 4))), "flash-of-genius");
  assert.equal(TFRRestlessWorkshopFeature(bearer(feature("tinkers-magic", 2, 4), feature("flash-of-genius", 3, 4))), "tinkers-magic");
  assert.equal(TFRRestlessWorkshopFeature(bearer(feature("tinkers-magic", 1, 4))), "tinkers-magic", "below level 7 there is no Flash of Genius");
  assert.equal(TFRRestlessWorkshopFeature(bearer(feature("tinkers-magic", 0, 4), feature("flash-of-genius", 1, 4))), null, "nothing to restore");
  assert.equal(TFRRestlessWorkshopFeature(bearer()), null);
});

test("a spell's class is read from dnd5e 6 sourceItem, including subclass spells", () => {
  const withSource = (sourceItem, parent) => ({ type: "spell", parent, system: { sourceItem } });
  assert.equal(TFRSpellSourceClass(withSource("class:wizard")), "wizard");
  assert.equal(TFRSpellSourceClass(withSource("feat:magic-initiate")), "");
  assert.equal(TFRSpellSourceClass(withSource("")), "");
  const cleric = { items: [{ type: "subclass", system: { identifier: "twilight-domain", classIdentifier: "cleric" } }] };
  assert.equal(TFRSpellSourceClass(withSource("subclass:twilight-domain", cleric)), "cleric");
  assert.equal(TFRSpellSourceClass(withSource("subclass:twilight-domain", { items: [] })), "", "unknown subclass");
  assert.equal(TFRSpellSourceClass({ system: { sourceClass: "bard" } }), "bard", "older data");

  const seer = actor([relicItem("mantle_first_seer", { bonus: 3 })], { system: { abilities: { int: { mod: 4 } } } });
  const bolt = damageRoll({ type: "damage", item: withSource("class:wizard"), actor: seer }, ["1d10"]);
  TFRAddSpellDamagePassive(bolt);
  assert.deepEqual(bolt.rolls[0].parts, ["1d10", "7"]);
  const chains = actor([relicItem("chains_patron", { bonus: 3 })]);
  const hex = damageRoll({ type: "damage", item: withSource("class:warlock"), actor: chains }, ["1d6"]);
  TFRAddBorrowedPower(hex);
  assert.deepEqual(hex.rolls[0].parts, ["1d6", "3"]);
});
