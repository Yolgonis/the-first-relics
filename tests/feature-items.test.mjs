import test from "node:test";
import assert from "node:assert/strict";
import "./foundry-stub.mjs";
import { TFRIsRelicGeneratedActorItem, TFRPrepareFeatureItemData } from "../src/22-feature-items.js";

const template = () => ({
  _id: "template-id",
  name: "Misty Step",
  img: "icons/template.webp",
  flags: { other: { kept: true } },
  system: {
    level: 2,
    method: "spell",
    preparation: { mode: "prepared", prepared: false },
    uses: { spent: 3, max: "2" },
    activities: {
      a1: { name: "Cast", consumption: { targets: [{ type: "spellSlots" }] }, uses: { spent: 2, max: "1", recovery: [{}] } }
    }
  }
});
const options = {
  name: "Fey Step", img: "icons/fey.webp", description: "<p>Teleport.</p>", relicId: "cloak_feywilds", slot: "active1",
  sourceTemplate: "Misty Step", charges: 1, range: 60, activation: "bonus", targetType: "space"
};

test("a feature item is a renamed copy of its template, marked as relic-generated", () => {
  const source = template();
  const data = TFRPrepareFeatureItemData(source, options);
  assert.equal(data._id, undefined);
  assert.equal(data.name, "Fey Step");
  assert.equal(data.img, "icons/fey.webp");
  assert.equal(data.system.description.value, "<p>Teleport.</p>");
  assert.deepEqual(data.flags.other, { kept: true });
  assert.equal(data.flags["the-first-relics"].relicId, "cloak_feywilds");
  assert.equal(data.flags["the-first-relics"].slot, "active1");
  assert.ok(TFRIsRelicGeneratedActorItem(data));
  assert.equal(source.name, "Misty Step", "the template is not modified");
  assert.equal(source._id, "template-id");
});

test("a feature item never spends spell slots and uses relic charges instead", () => {
  const data = TFRPrepareFeatureItemData(template(), options);
  assert.equal(data.system.level, 0);
  assert.equal(data.system.method, "atwill");
  assert.equal(data.system.preparation.mode, "atwill");
  assert.equal(data.system.uses.spent, 0);
  const activity = data.system.activities.a1;
  assert.deepEqual(activity.consumption.targets, [{ type: "itemUses", value: "1", target: "" }]);
  assert.deepEqual(activity.consumption.scaling, { allowed: false });
  assert.deepEqual(activity.uses, { spent: 0, max: "", recovery: [] });
  assert.equal(activity.activation.type, "bonus");
  assert.deepEqual(activity.range, { value: "60", units: "ft", override: true });
  assert.equal(activity.target.affects.type, "space");
  assert.equal(activity.flags["the-first-relics"].relicFeatureItem, true);
});

test("without charges the activity consumes nothing", () => {
  const data = TFRPrepareFeatureItemData(template(), { ...options, charges: 0 });
  assert.deepEqual(data.system.activities.a1.consumption.targets, []);
});

test("only module-generated actor items count as relic-generated", () => {
  const item = flags => ({ flags: { "the-first-relics": flags } });
  for (const flags of [{ spellbookFeature: true }, { resolvedTemplateItem: true }, { relicFeatureItem: true }, { architecture: "template-resolver" }]) {
    assert.equal(TFRIsRelicGeneratedActorItem(item(flags)), true, JSON.stringify(flags));
  }
  // The relic itself must never be caught by the feature-item cleanup.
  assert.equal(TFRIsRelicGeneratedActorItem(item({ relicId: "cloak_feywilds", stage: "dormant" })), false);
  assert.equal(TFRIsRelicGeneratedActorItem({ flags: {} }), false);
  assert.equal(TFRIsRelicGeneratedActorItem(null), false);
});
