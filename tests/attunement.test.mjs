import test from "node:test";
import assert from "node:assert/strict";
import { notifications } from "./foundry-stub.mjs";
import {
  TFRActorHasClass,
  TFRAttunementForItem,
  TFRBlockAttunementRequirementEdit,
  TFRBlockRelicFeatureUse,
  TFRBlockWrongClassAttunement,
  TFRNormalizeClassAttunementOnCreate,
  TFRRegisterAttunementRefusal,
  TFRRelicNeedsAttunement
} from "../src/02-attunement.js";

const actor = (name, ...classes) => ({
  documentName: "Actor",
  name,
  classes: Object.fromEntries(classes.map(identifier => [identifier, {}])),
  items: []
});
const relicItem = (relicId, parent, attuned = false) => ({
  name: "Test Relic",
  flags: { "the-first-relics": { relicId } },
  system: { attuned },
  parent
});
const attune = { "system.attuned": true };
const asPlayer = fn => {
  game.user.isGM = false;
  try { return fn(); } finally { game.user.isGM = true; }
};

test.before(async () => {
  TFRRegisterAttunementRefusal();
  await new Promise(resolve => setTimeout(resolve, 50)); // relic classes load asynchronously
});
test.beforeEach(() => { notifications.length = 0; });

test("class match uses the class identifier or the class item", () => {
  assert.equal(TFRActorHasClass(actor("A", "monk"), "Monk"), true);
  assert.equal(TFRActorHasClass(actor("A", "wizard", "monk"), "Monk"), true);
  assert.equal(TFRActorHasClass(actor("A", "wizard"), "Monk"), false);
  assert.equal(TFRActorHasClass({ items: [{ type: "class", name: "Keşiş", system: { identifier: "monk" } }] }, "Monk"), true);
  assert.equal(TFRActorHasClass({ items: [] }, "Monk"), false);
});

test("a player cannot attune a relic without its class", () => {
  const item = relicItem("bands_inner_dragon", actor("Carry", "wizard"));
  assert.equal(asPlayer(() => TFRBlockWrongClassAttunement(item, attune)), false);
  assert.match(notifications[0], /^warn: Test Relic requires attunement by a Monk\. Carry cannot attune/);
});

test("a player with the class attunes without a notice", () => {
  const item = relicItem("girdle_unbroken", actor("Verdant", "barbarian"));
  assert.equal(asPlayer(() => TFRBlockWrongClassAttunement(item, attune)), undefined);
  assert.deepEqual(notifications, []);
});

test("a GM can override, with a notice", () => {
  const item = relicItem("bands_inner_dragon", actor("Carry", "wizard"));
  assert.equal(TFRBlockWrongClassAttunement(item, attune), undefined);
  assert.match(notifications[0], /^info: .*GM override/);
});

test("other updates and non-relic items are ignored", () => {
  const wrongClass = actor("Carry", "wizard");
  const check = (item, changes) => asPlayer(() => TFRBlockWrongClassAttunement(item, changes));
  assert.equal(check(relicItem("bands_inner_dragon", wrongClass), { name: "x" }), undefined);
  assert.equal(check(relicItem("bands_inner_dragon", wrongClass), { "system.attuned": false }), undefined);
  assert.equal(check(relicItem("bands_inner_dragon", wrongClass, true), attune), undefined, "already attuned");
  assert.equal(check({ name: "Sword", flags: {}, system: {}, parent: wrongClass }, attune), undefined);
  assert.equal(check(relicItem("bands_inner_dragon", null), attune), undefined, "unowned world item");
  assert.deepEqual(notifications, []);
});

test("class names with spaces match the class identifier slug", () => {
  assert.equal(TFRActorHasClass(actor("Hunter", "monster-hunter"), "Monster Hunter"), true);
  assert.equal(TFRActorHasClass(actor("Tinker", "artificer"), "Artificer"), true);
  assert.equal(TFRActorHasClass(actor("Tinker", "artificer"), "Monster Hunter"), false);
});

// A relic item on an actor, with the stage flag and attunement fields the class rules read.
const carried = (relicId, bearer, { stage = "dormant", attunement = "required", attuned = false, refuses = false } = {}) => {
  const item = {
    name: "Test Relic",
    flags: { "the-first-relics": { relicId, stage, refusesAttunement: refuses } },
    system: { attunement, attuned },
    parent: bearer,
    updateSource(changes) { for (const [key, value] of Object.entries(changes)) this.system[key.replace("system.", "")] = value; }
  };
  return item;
};

test("an Exalted relic stops requiring attunement only for a bearer of its class", () => {
  const barbarian = actor("Kharok's Chosen", "barbarian");
  const wizard = actor("Borrower", "wizard");
  assert.equal(TFRAttunementForItem(carried("girdle_unbroken", barbarian, { stage: "awakened" })), "required");
  assert.equal(TFRAttunementForItem(carried("girdle_unbroken", barbarian, { stage: "exalted" })), "");
  assert.equal(TFRAttunementForItem(carried("girdle_unbroken", wizard, { stage: "exalted" })), "required", "another class always needs attunement");
  assert.equal(TFRAttunementForItem(carried("bandolier_first_slayer", actor("Hunter", "monster-hunter"), { stage: "exalted" })), "");
});

test("a relic placed on an actor takes the requirement that fits the bearer", () => {
  const onWizard = carried("girdle_unbroken", actor("Borrower", "wizard"), { stage: "exalted", attunement: "" });
  TFRNormalizeClassAttunementOnCreate(onWizard);
  assert.equal(onWizard.system.attunement, "required");

  const handedBack = carried("girdle_unbroken", actor("Kharok's Chosen", "barbarian"), { stage: "exalted", attunement: "required" });
  TFRNormalizeClassAttunementOnCreate(handedBack);
  assert.equal(handedBack.system.attunement, "", "the right class gets the Exalted benefit back");

  const refusing = carried("girdle_unbroken", actor("Kharok's Chosen", "barbarian"), { stage: "exalted", attunement: "required", refuses: true });
  TFRNormalizeClassAttunementOnCreate(refusing);
  assert.equal(refusing.system.attunement, "required", "a refusing relic stays locked");

  const worldItem = carried("girdle_unbroken", null, { stage: "exalted", attunement: "" });
  TFRNormalizeClassAttunementOnCreate(worldItem);
  assert.equal(worldItem.system.attunement, "", "items outside an actor are left alone");
});

test("abilities are locked while a carried relic needs attunement", () => {
  const barbarian = actor("Kharok's Chosen", "barbarian");
  const unattuned = carried("girdle_unbroken", barbarian);
  assert.equal(TFRRelicNeedsAttunement(unattuned), true);
  assert.equal(TFRBlockRelicFeatureUse(unattuned, "Primal Surge"), true);
  assert.match(notifications.at(-1), /is not attuned\. Primal Surge cannot be used/);

  assert.equal(TFRBlockRelicFeatureUse(carried("girdle_unbroken", barbarian, { attuned: true }), "Primal Surge"), false);
  assert.equal(TFRBlockRelicFeatureUse(carried("girdle_unbroken", barbarian, { stage: "exalted", attunement: "" }), "Primal Surge"), false, "Exalted on its own class");
  assert.equal(TFRRelicNeedsAttunement(carried("girdle_unbroken", null)), false, "world items are not carried");

  const refusing = carried("girdle_unbroken", barbarian, { refuses: true });
  assert.equal(TFRBlockRelicFeatureUse(refusing, "Primal Surge"), true);
  assert.match(notifications.at(-1), /refuses attunement/);
});

test("only a GM can change whether a relic requires attunement", () => {
  game.users.get = () => undefined; // as in Foundry when the hook passes no user id
  const read = (object, path) => path.split(".").reduce((value, key) => value?.[key], object);
  foundry.utils.hasProperty = (object, path) => read(object, path) !== undefined;
  foundry.utils.getProperty = read;
  const item = carried("girdle_unbroken", actor("Borrower", "wizard"), { stage: "exalted" });
  assert.equal(asPlayer(() => TFRBlockAttunementRequirementEdit(item, { "system.attunement": "" })), false);
  assert.equal(asPlayer(() => TFRBlockAttunementRequirementEdit(item, { "system.attunement": "required" })), undefined, "no real change");
  assert.equal(asPlayer(() => TFRBlockAttunementRequirementEdit(item, { name: "Renamed" })), undefined);
  assert.equal(TFRBlockAttunementRequirementEdit(item, { "system.attunement": "" }), undefined, "GM");
  assert.equal(asPlayer(() => TFRBlockAttunementRequirementEdit({ flags: {}, system: {} }, { "system.attunement": "" })), undefined, "not a relic");
});
