import test from "node:test";
import assert from "node:assert/strict";
import "./foundry-stub.mjs";
import {
  TFRActiveAvatarEffect,
  TFRAddAvatarRider,
  TFRAvatarRiderApplies,
  TFRAvatarRiderPart,
  TFRDamageRollKind
} from "../src/27-passive-triggers.js";
import { TFR_RELIC_DEFINITIONS } from "../src/relics/index.js";
import { FIXTURE_ID, registerFixtureRelic } from "./fixture-relic.mjs";

registerFixtureRelic(); // the only relic here with an own-turn rider

const MODULE = "the-first-relics";
const read = (object, path) => path.split(".").reduce((value, key) => value?.[key], object);

function relicItem(relicId, name) {
  const item = {
    name, isOwner: true, flags: { [MODULE]: { relicId, stage: "exalted" } },
    getFlag: (scope, key) => read(item.flags[scope], key),
    setFlag: async (scope, key, value) => { item.flags[scope][key] = value; }
  };
  return item;
}
const avatarEffect = relicId => ({ name: "Avatar", disabled: false, isSuppressed: false, flags: { [MODULE]: { relicId, slot: "avatar" } } });
function bearer(relicId, relicName, { classes = {}, effects = [avatarEffect(relicId)] } = {}) {
  return {
    name: "Bearer", uuid: `Actor.${Math.random()}`, items: [relicItem(relicId, relicName)], effects,
    classes: Object.fromEntries(Object.entries(classes).map(([id, levels]) => [id, { system: { levels } }]))
  };
}
const weaponAttack = (actor, action = "mwak") => ({ type: "attack", actionType: action, actor, item: { type: "weapon", system: {} }, attack: { type: { value: action === "mwak" ? "melee" : "ranged", classification: "weapon" } } });
const spellDamage = (actor, { sourceItem = "", identifier = "x", type = "damage" } = {}) => ({ type, actor, item: { type: "spell", system: { sourceItem, identifier } } });
const rolled = activity => { const config = { subject: activity, rolls: [{ parts: ["1d8"] }] }; TFRAddAvatarRider(config); return config.rolls[0].parts; };

test.beforeEach(() => { game.combat = null; game.combats = []; });

test("damage rolls are classified by what made them", () => {
  const actor = {};
  assert.deepEqual(TFRDamageRollKind(weaponAttack(actor)), { heal: false, attack: true, weapon: true, melee: true, spellClass: "", eldritchBlast: false });
  assert.equal(TFRDamageRollKind(weaponAttack(actor, "rwak")).melee, false);
  assert.equal(TFRDamageRollKind({ type: "attack", actionType: "msak", item: { type: "spell", system: { sourceItem: "class:wizard" } } }).weapon, false, "a spell attack is not a weapon attack");
  assert.equal(TFRDamageRollKind(spellDamage(actor, { sourceItem: "class:warlock" })).spellClass, "warlock");
  assert.equal(TFRDamageRollKind(spellDamage(actor, { identifier: "eldritch-blast" })).eldritchBlast, true);
  assert.equal(TFRDamageRollKind(spellDamage(actor, { type: "heal" })).heal, true);
});

test("each kind of rider applies to the right rolls only", () => {
  const kinds = {
    melee: TFRDamageRollKind(weaponAttack({})),
    ranged: TFRDamageRollKind(weaponAttack({}, "rwak")),
    warlock: TFRDamageRollKind(spellDamage({}, { sourceItem: "class:warlock" })),
    druid: TFRDamageRollKind(spellDamage({}, { sourceItem: "class:druid" })),
    other: TFRDamageRollKind(spellDamage({}, { sourceItem: "class:wizard" })),
    heal: TFRDamageRollKind(spellDamage({}, { type: "heal" }))
  };
  const applies = on => Object.keys(kinds).filter(name => TFRAvatarRiderApplies({ on, classSpell: "druid" }, kinds[name]));
  assert.deepEqual(applies("melee-weapon"), ["melee"]);
  assert.deepEqual(applies("weapon"), ["melee", "ranged"]);
  assert.deepEqual(applies("warlock"), ["warlock"]);
  assert.deepEqual(applies("attack-or-class-spell"), ["melee", "ranged", "druid"]);
  assert.deepEqual(applies("any"), ["melee", "ranged", "warlock", "druid", "other"], "never healing");
  assert.deepEqual(applies("something-else"), []);
});

test("a rider is dice or the bearer's levels in a class", () => {
  assert.equal(TFRAvatarRiderPart({ dice: "2d8", type: "radiant" }, {}), "2d8[radiant]");
  assert.equal(TFRAvatarRiderPart({ level: "barbarian", type: "force" }, { classes: { barbarian: { system: { levels: 7 } } } }), "7[force]");
  assert.equal(TFRAvatarRiderPart({ level: "barbarian", type: "force" }, { classes: {} }), "", "no levels, no damage");
});

test("the avatar must be active on the bearer", () => {
  const girdle = TFR_RELIC_DEFINITIONS.girdle_unbroken.abilities.avatar.name;
  const active = bearer("girdle_unbroken", "Girdle of the Unbroken", { classes: { barbarian: 5 } });
  assert.ok(TFRActiveAvatarEffect(active, "girdle_unbroken"));
  assert.deepEqual(rolled(weaponAttack(active)), ["1d8", "5[force]"]);

  const none = bearer("girdle_unbroken", "Girdle of the Unbroken", { classes: { barbarian: 5 }, effects: [] });
  assert.equal(TFRActiveAvatarEffect(none, "girdle_unbroken"), null);
  assert.deepEqual(rolled(weaponAttack(none)), ["1d8"]);

  const disabled = bearer("girdle_unbroken", "Girdle of the Unbroken", { classes: { barbarian: 5 }, effects: [{ ...avatarEffect("girdle_unbroken"), disabled: true }] });
  assert.deepEqual(rolled(weaponAttack(disabled)), ["1d8"]);

  const byName = bearer("girdle_unbroken", "Girdle of the Unbroken", { classes: { barbarian: 5 }, effects: [{ name: `${girdle} — Girdle of the Unbroken`, flags: {} }] });
  assert.ok(TFRActiveAvatarEffect(byName, "girdle_unbroken"), "the module's own helper effect is recognized by name");

  const otherRelic = bearer("girdle_unbroken", "Girdle of the Unbroken", { classes: { barbarian: 5 }, effects: [avatarEffect("aegis_dawn")] });
  assert.deepEqual(rolled(weaponAttack(otherRelic)), ["1d8"], "another relic's avatar does not count");
});

test("riders attach to their own kind of roll", () => {
  const barbarian = bearer("girdle_unbroken", "Girdle of the Unbroken", { classes: { barbarian: 5 } });
  assert.deepEqual(rolled(weaponAttack(barbarian, "rwak")), ["1d8"], "the Girdle needs a melee weapon hit");
  const fighter = bearer("aegis_dawn", "Aegis of the Dawn");
  assert.deepEqual(rolled(weaponAttack(fighter, "rwak")), ["1d8", "2d8[radiant]"], "the Aegis accepts any weapon hit");
  const warlock = bearer("chains_patron", "Chains of the Patron", { classes: { warlock: 9 } });
  assert.deepEqual(rolled(spellDamage(warlock, { identifier: "eldritch-blast" })), ["1d8", "9[necrotic]"]);
  assert.deepEqual(rolled(spellDamage(warlock, { sourceItem: "class:wizard" })), ["1d8"]);
  const sorcerer = bearer("blood_first_dragon", "Blood of the First Dragon");
  assert.deepEqual(rolled(spellDamage(sorcerer, { sourceItem: "class:sorcerer" })), ["1d8", "2d10[fire]"]);
  assert.deepEqual(rolled(spellDamage(sorcerer, { type: "heal" })), ["1d8"], "healing never gains damage");
});

test("a once-per-turn rider applies once per turn in combat", () => {
  const fighter = bearer("aegis_dawn", "Aegis of the Dawn");
  const other = { name: "Other" };
  game.combat = { id: "c1", round: 1, turn: 0, started: true, combatant: { actor: other }, combatants: [{ actor: fighter }, { actor: other }] };
  assert.deepEqual(rolled(weaponAttack(fighter)), ["1d8", "2d8[radiant]"], "also on someone else's turn (opportunity attack)");
  assert.deepEqual(rolled(weaponAttack(fighter)), ["1d8"], "second hit in the same turn");
  game.combat.turn = 1;
  assert.deepEqual(rolled(weaponAttack(fighter)), ["1d8", "2d8[radiant]"], "next turn");
});

test("an own-turn rider waits for the bearer's turn", () => {
  const hunter = bearer(FIXTURE_ID, "Sigil of the Fixture");
  const other = { name: "Other" };
  game.combat = { id: "c2", round: 1, turn: 0, started: true, combatant: { actor: other }, combatants: [{ actor: hunter }, { actor: other }] };
  assert.deepEqual(rolled(weaponAttack(hunter)), ["1d8"], "not on another creature's turn");
  game.combat.turn = 1;
  game.combat.combatant = { actor: hunter };
  assert.deepEqual(rolled(weaponAttack(hunter)), ["1d8", "1d8[psychic]"]);
  assert.deepEqual(rolled(weaponAttack(hunter)), ["1d8"], "once on that turn");
});

test("outside combat there are no turns, so the rider is always added", () => {
  const fighter = bearer("aegis_dawn", "Aegis of the Dawn");
  assert.deepEqual(rolled(weaponAttack(fighter)), ["1d8", "2d8[radiant]"]);
  assert.deepEqual(rolled(weaponAttack(fighter)), ["1d8", "2d8[radiant]"]);
});
