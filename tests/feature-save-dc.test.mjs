import test from "node:test";
import assert from "node:assert/strict";
import "./foundry-stub.mjs";
import { TFRActorRelicBonus, TFRFeatureSaveDcBonus, TFRPatchFeatureSaveDc } from "../src/31-feature-save-dc.js";

const M = "the-first-relics";
function relic(bonus, { disabled = false, isSuppressed = false } = {}) {
  return {
    type: "equipment", flags: { [M]: { relicId: "bands_inner_dragon" } },
    getFlag: (scope, key) => ({ relicId: "bands_inner_dragon" })[key],
    effects: [{ flags: { [M]: { relicBonus: true } }, disabled, isSuppressed, changes: [{ key: "system.attributes.ac.bonus", value: String(bonus) }], getFlag: (s, k) => k === "relicBonus" }]
  };
}
const plain = type => ({ type, getFlag: () => undefined, effects: [] });
const save = (item, actor, dc) => ({ item, actor, save: { dc: { value: 13, ...dc } }, labels: {} });

test("the bonus comes from relics that are active right now", () => {
  assert.equal(TFRActorRelicBonus({ items: [relic(2), plain("feat")] }), 2);
  assert.equal(TFRActorRelicBonus({ items: [relic(2, { isSuppressed: true })] }), 0, "not attuned or not equipped");
  assert.equal(TFRActorRelicBonus({ items: [relic(2, { disabled: true })] }), 0);
  assert.equal(TFRActorRelicBonus({ items: [relic(1), relic(3)] }), 4, "two relics add up, like their other bonuses");
  assert.equal(TFRActorRelicBonus({ items: [plain("feat")] }), 0);
});

test("only a feature DC written as a formula from the bearer's own numbers is missing the bonus", () => {
  const actor = { items: [relic(2)] };
  assert.equal(TFRFeatureSaveDcBonus(save(plain("feat"), actor, { calculation: "", formula: "8 + @prof + @abilities.wis.mod" })), 2, "Elemental Strikes");
  assert.equal(TFRFeatureSaveDcBonus(save(plain("weapon"), actor, { calculation: "", formula: "8 + @mod + @prof" })), 2, "Grapple and Shove");
  assert.equal(TFRFeatureSaveDcBonus(save(plain("feat"), actor, { calculation: "wis", formula: "" })), 0, "dnd5e adds spell.dc to ability DCs itself");
  assert.equal(TFRFeatureSaveDcBonus(save(plain("spell"), actor, { calculation: "spellcasting", formula: "" })), 0);
  assert.equal(TFRFeatureSaveDcBonus(save(plain("spell"), actor, { calculation: "", formula: "8 + @prof + @mod" })), 0, "a spell is never a feature");
  assert.equal(TFRFeatureSaveDcBonus(save(plain("consumable"), actor, { calculation: "", formula: "15" })), 0, "a fixed DC belongs to the item");
  assert.equal(TFRFeatureSaveDcBonus(save(plain("feat"), actor, { calculation: "", formula: "@abilities.wis.dc" })), 0, "an ability DC already contains it");
  assert.equal(TFRFeatureSaveDcBonus(save(plain("feat"), actor, { calculation: "", formula: "@attributes.spell.dc + 1" })), 0, "the spell save DC already contains it");
  assert.equal(TFRFeatureSaveDcBonus(save(plain("feat"), actor, { calculation: "", formula: "8 + @prof + @abilities.dex.mod" })), 2);
  assert.equal(TFRFeatureSaveDcBonus(save(actor.items[0], actor, { calculation: "", formula: "8 + @prof + @abilities.wis.mod + 2" })), 0, "the relic's own abilities already contain it");
  assert.equal(TFRFeatureSaveDcBonus(save(plain("feat"), { items: [plain("feat")] }, { calculation: "", formula: "8 + @prof" })), 0, "no relic");
  assert.equal(TFRFeatureSaveDcBonus(save(plain("feat"), null, { calculation: "", formula: "8 + @prof" })), 0, "an unowned item");
});

test("the save activity classes are wrapped once and the DC and its label follow", () => {
  class Base { prepareFinalData() { this.save.dc.value = 13; this.labels = { save: "DC 13" }; return "done"; } }
  Base.schema = { getField: path => path === "save.dc" };
  class Child extends Base {}
  Child.schema = Base.schema;
  class NoSave { prepareFinalData() {} }
  NoSave.schema = { getField: () => null };
  CONFIG.DND5E = { activityTypes: { save: { documentClass: Base }, other: { documentClass: Child }, utility: { documentClass: NoSave } } };
  game.i18n = { format: (key, data) => `${key} ${data.dc}` };
  assert.equal(TFRPatchFeatureSaveDc(), 1, "the child inherits the wrap; the class without a save DC is left alone");
  assert.equal(TFRPatchFeatureSaveDc(), 0);

  const activity = Object.assign(new Child(), { item: plain("feat"), actor: { items: [relic(3)] }, save: { dc: { calculation: "", formula: "8 + @prof + @abilities.wis.mod" } } });
  assert.equal(activity.prepareFinalData(), "done");
  assert.equal(activity.save.dc.value, 16);
  assert.equal(activity.labels.save, "DND5E.SaveDC 16");
  activity.prepareFinalData();
  assert.equal(activity.save.dc.value, 16, "preparing again does not add it twice");
});
