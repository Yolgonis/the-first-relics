import test from "node:test";
import assert from "node:assert/strict";
import { relics, repoFileExists } from "./foundry-stub.mjs";
import { registerFixtureRelic } from "./fixture-relic.mjs";
import { TFR_FINAL_FORM_BONUS, TFR_FINAL_FORM_CHARGES, TFR_MODULE_ID } from "../src/00-core.js";
import { TFRAttunementForStage, TFRRelicStageImage } from "../src/01-stages-and-text.js";
import { TFRBuildDescription, TFRBuildNativeActivityEffects, TFRGetAbilityDefinition } from "../src/03-activities.js";
import {
  TFRBuildItem,
  TFRClearLockedActivities,
  TFRCurrentModuleArt,
  TFRHasUniversalRelicBonus,
  TFRRelicBonusEffect,
  TFRRelicItemSignatureUnlocked,
  TFRRelicItemStage,
  TFRUnlockedActivitySlots
} from "../src/04-items.js";
import { TFRApplyConditionSpecToRefs } from "../src/12-conditions.js";
import { TFRRelicAbilityRuntimeSpec } from "../src/14-ability-runtime.js";

// [stage, signature unlocked]; the last one is the Final Form.
const FORMS = [["dormant", false], ["awakened", false], ["exalted", false], ["exalted", true]];
const eachForm = fn => {
  for (const relic of relics) for (const [stage, signature] of FORMS) fn(relic, stage, signature, `${relic.id} ${stage}${signature ? " final" : ""}`);
};

test("a built relic item carries its identity, stage flags and art", () => {
  eachForm((relic, stage, signature, label) => {
    const item = TFRBuildItem(relic, stage, 1, signature);
    assert.equal(item.name, relic.name, label);
    assert.equal(item.img, TFRRelicStageImage(relic, stage, signature), label);
    assert.ok(repoFileExists(item.img), `${label}: ${item.img}`);
    assert.equal(item.system.attunement, TFRAttunementForStage(stage), label);
    assert.equal(item.flags[TFR_MODULE_ID].relicId, relic.id, label);
    assert.equal(TFRRelicItemStage(item), stage, label);
    assert.equal(TFRRelicItemSignatureUnlocked(item), signature, label);
    assert.equal(item.flags[TFR_MODULE_ID].finalForm, signature, label);
  });
});

test("charges follow the stage and rise to the Final Form maximum", () => {
  eachForm((relic, stage, signature, label) => {
    const expected = signature ? TFR_FINAL_FORM_CHARGES : relic.stages[stage].charges;
    const { uses } = TFRBuildItem(relic, stage, 1, signature).system;
    assert.equal(uses.max, String(expected), label);
    assert.equal(uses.spent, 0, label);
  });
});

test("only the activities unlocked at the stage are built", () => {
  eachForm((relic, stage, signature, label) => {
    const { activities } = TFRBuildItem(relic, stage, 1, signature).system;
    assert.deepEqual(Object.keys(activities), TFRUnlockedActivitySlots(stage, signature), label);
    for (const [slot, activity] of Object.entries(activities)) {
      assert.equal(activity.flags[TFR_MODULE_ID].relicId, relic.id, `${label} ${slot}`);
      assert.equal(activity.flags[TFR_MODULE_ID].slot, slot, `${label} ${slot}`);
      assert.equal(activity.name, TFRGetAbilityDefinition(relic, slot).name, `${label} ${slot}`);
      assert.ok(activity.type, `${label} ${slot} type`);
    }
  });
});

test("activity sort values keep the slot order", () => {
  eachForm((relic, stage, signature, label) => {
    const sorts = Object.values(TFRBuildItem(relic, stage, 1, signature).system.activities).map(activity => activity.sort);
    assert.deepEqual(sorts, [...sorts].sort((a, b) => a - b), label);
    assert.equal(new Set(sorts).size, sorts.length, label);
  });
});

test("every built item has one relic bonus effect with the stage bonus", () => {
  eachForm((relic, stage, signature, label) => {
    const item = TFRBuildItem(relic, stage, 1, signature);
    const bonus = signature ? TFR_FINAL_FORM_BONUS : relic.stages[stage].bonus;
    assert.equal(item.effects.filter(effect => effect.flags?.[TFR_MODULE_ID]?.relicBonus).length, 1, label);
    assert.ok(TFRRelicBonusEffect(item).transfer, label);
    assert.ok(TFRHasUniversalRelicBonus(item, bonus), `${label} +${bonus}`);
    assert.equal(TFRHasUniversalRelicBonus(item, bonus + 1), false, `${label} not +${bonus + 1}`);
  });
});

test("effects an activity applies exist on the item", () => {
  eachForm((relic, stage, signature, label) => {
    const item = TFRBuildItem(relic, stage, 1, signature);
    const ids = item.effects.map(effect => effect._id).filter(Boolean);
    assert.equal(new Set(ids).size, ids.length, `${label} effect ids are unique`);
    for (const [slot, activity] of Object.entries(item.system.activities)) {
      for (const ref of activity.effects || []) assert.ok(ids.includes(ref._id), `${label} ${slot} -> ${ref._id}`);
    }
    const native = TFRBuildNativeActivityEffects(relic, stage, signature);
    for (const effect of native) assert.ok(ids.includes(effect._id), `${label} native effect ${effect._id}`);
  });
});

test("the true name stays sealed until the signature unlocks", () => {
  for (const relic of relics) {
    for (const stage of ["dormant", "awakened", "exalted"]) {
      const sealed = TFRBuildDescription(relic, stage, false);
      assert.ok(!sealed.includes(relic.trueName.name), `${relic.id} ${stage} hides ${relic.trueName.name}`);
      assert.ok(sealed.includes("???"), `${relic.id} ${stage}`);
    }
    assert.ok(TFRBuildDescription(relic, "exalted", true).includes(relic.trueName.full), `${relic.id} reveals its true name`);
  }
});

test("the description lists exactly the passives unlocked at the stage", () => {
  const name = html => html.match(/<strong>(.*?)\.?<\/strong>/)[1];
  for (const relic of relics) {
    for (const [stage, count] of [["dormant", 2], ["awakened", 3], ["exalted", 4]]) {
      const text = TFRBuildDescription(relic, stage, false);
      relic.features.passives.forEach((passive, index) => {
        assert.equal(text.includes(name(passive)), index < count, `${relic.id} ${stage} passive ${index}`);
      });
    }
  }
});

test("clearing locked activities deletes every slot that is not kept", async () => {
  const updates = [];
  const item = { system: { activities: { active1: {}, active3: {}, avatar: {}, stray: {} } }, update: async patch => updates.push(patch) };
  assert.equal(await TFRClearLockedActivities(item, ["active1", "active2"]), true);
  assert.deepEqual(Object.keys(updates[0]).sort(), [
    "system.activities.-=active3", "system.activities.-=active4", "system.activities.-=avatar",
    "system.activities.-=signature", "system.activities.-=stray"
  ]);
  assert.equal(await TFRClearLockedActivities(null), false);
});

test("each form of a relic has its own art", () => {
  const [relic] = relics;
  const folder = relic.icon.split("/").pop().replace(/\.webp$/, "");
  const image = form => `modules/the-first-relics/art/icons/stages/${folder}/${form}.webp`;
  assert.equal(TFRRelicStageImage(relic, "dormant"), image("dormant"));
  assert.equal(TFRRelicStageImage(relic, "awakened"), image("awakened"));
  assert.equal(TFRRelicStageImage(relic, "exalted"), image("exalted"));
  assert.equal(TFRRelicStageImage(relic, "exalted", true), image("final-form"));
  assert.equal(TFRRelicStageImage(relic, "awakened", true), image("awakened"), "Final Form needs Exalted");
  assert.equal(TFRRelicStageImage(relic, "unknown"), image("dormant"));
  assert.equal(TFRRelicStageImage({ icon: "" }, "dormant"), "icons/svg/item-bag.svg");
});

test("old PNG module art maps to the WebP files, other images are untouched", () => {
  assert.equal(TFRCurrentModuleArt("modules/the-first-relics/art/icons/v1/aegis-dawn.png"), "modules/the-first-relics/art/icons/v1/aegis-dawn.webp");
  assert.equal(TFRCurrentModuleArt("modules/the-first-relics/art/icons/stages/aegis-dawn/dormant.webp"), "modules/the-first-relics/art/icons/stages/aegis-dawn/dormant.webp");
  assert.equal(TFRCurrentModuleArt("worlds/mine/shield.png"), "worlds/mine/shield.png");
  assert.equal(TFRCurrentModuleArt(null), "");
});

test("every image a built item or its effects use exists", () => {
  for (const relic of relics) {
    const item = TFRBuildItem(relic, "exalted", 1, true);
    for (const img of [item.img, ...item.effects.map(effect => effect.img)]) {
      if (String(img).startsWith("modules/")) assert.ok(repoFileExists(img), `${relic.id}: ${img}`);
    }
  }
});

// ---- Features only add-on relics use, exercised through a registered fixture relic ----

const fixture = registerFixtureRelic().data;

test("a save ability with damage dice deals them on a failed save and half on a success", () => {
  const vise = TFRBuildItem(fixture, "awakened", 1, false).system.activities.active4;
  assert.equal(vise.type, "save");
  assert.equal(vise.save.ability, "str");
  assert.equal(vise.damage.onSave, "half");
  assert.deepEqual([vise.damage.parts[0].number, vise.damage.parts[0].denomination, vise.damage.parts[0].types], [8, 6, ["force"]]);
  const girdle = relics.find(relic => relic.id === "girdle_unbroken");
  assert.deepEqual(TFRBuildItem(girdle, "awakened", 1, false).system.activities.active4.damage, { parts: [] }, "a save without dice has no damage");
});

test("the attunement line uses the right article for the class", () => {
  const line = relic => TFRBuildDescription(relic, "dormant", false).match(/requires attunement by [^<]+/)[0];
  assert.equal(line(fixture), "requires attunement by an Oracle Knight");
  assert.equal(line(relics.find(relic => relic.id === "girdle_unbroken")), "requires attunement by a Barbarian");
});

test("relics of classes without spellcasting use their own save DC formula", () => {
  const dc = (relic, slot, stage, signature = false) => TFRBuildItem(relic, stage, 1, signature).system.activities[slot].save.dc;
  const core = id => relics.find(relic => relic.id === id);
  assert.deepEqual(dc(fixture, "active4", "awakened"), { calculation: "", formula: "8 + @prof + @abilities.int.mod + 2" });
  assert.deepEqual(dc(fixture, "active4", "exalted", true), { calculation: "", formula: "8 + @prof + @abilities.int.mod + 5" });
  assert.deepEqual(dc(core("girdle_unbroken"), "active4", "exalted"), { calculation: "", formula: "8 + @prof + @abilities.str.mod + 3" });
  assert.deepEqual(dc(core("chains_patron"), "active3", "awakened"), { calculation: "spellcasting", formula: "" }, "casters keep their spell save DC");
});

test("an Exalted relic's description still names its class", () => {
  const text = TFRBuildDescription(fixture, "exalted", false);
  assert.ok(text.includes("Artifact, usable only by an Oracle Knight"));
  assert.ok(text.includes("it answers only to an Oracle Knight"));
});

test("an add-on relic's item art comes from the add-on's own folder", () => {
  for (const [stage, signature, form] of [["dormant", false, "dormant"], ["awakened", false, "awakened"], ["exalted", true, "final-form"]]) {
    assert.equal(TFRBuildItem(fixture, stage, 1, signature).img, `modules/the-first-relics-fixture/art/icons/stages/sigil-fixture/${form}.webp`);
  }
});

test("hover is an OVERRIDE change, and older CUSTOM ones are migrated", async () => {
  const { TFRFixBooleanChanges } = await import("../src/04-items.js");
  const { TFRAllRelicEffectChanges } = await import("../src/dnd5e-contract.js");
  const hover = TFRAllRelicEffectChanges().filter(change => change.key === "system.attributes.movement.hover");
  assert.ok(hover.length > 0);
  assert.ok(hover.every(change => Number(change.mode) === 5), "CUSTOM changes on a schema field never reach the hook in Foundry 14");
  const key = "system.attributes.movement.hover";
  assert.deepEqual(TFRFixBooleanChanges([{ key, type: "custom", value: true, priority: 20 }, { key: "system.attributes.movement.speeds.fly", type: "upgrade", value: "30" }]),
    [{ key, type: "override", value: "true", priority: 20 }, { key: "system.attributes.movement.speeds.fly", type: "upgrade", value: "30" }]);
  assert.deepEqual(TFRFixBooleanChanges([{ key, mode: 0, value: "true" }]), [{ key, mode: 5, value: "true" }]);
  assert.equal(TFRFixBooleanChanges([{ key, type: "override", value: "true" }]), null);
});

test("The World Shall Kneel blocks Reactions: both ways of applying it use the icon Midi-QOL looks for", async () => {
  const icon = "systems/dnd5e/icons/svg/statuses/no-reactions.svg";
  const crown = relics.find(relic => relic.id === "crown_conqueror");
  const native = TFRBuildNativeActivityEffects(crown, "exalted", true).find(effect => effect.flags[TFR_MODULE_ID]?.slot === "signature");
  assert.equal(native.img, icon);
  assert.ok(native.statuses.includes("frightened") && native.statuses.includes("prone"));

  // `expiry` reaches the effect on both paths, and is left out when a relic does not set it.
  assert.ok(!("expiry" in native.duration));
  const created = [];
  const target = { documentName: "Actor", name: "Target", items: [], effects: [], createEmbeddedDocuments: async (type, data) => { created.push(...data); return data; } };
  await TFRApplyConditionSpecToRefs({ id: "bearer", name: "Bearer" }, crown, null, TFRGetAbilityDefinition(crown, "signature"), { ...TFRRelicAbilityRuntimeSpec(crown.id, "signature"), expiry: "turnEnd" }, [{ actor: target }]);
  const [kneeling, prone] = created;
  assert.deepEqual([kneeling.statuses, kneeling.img], [["frightened"], icon]);
  assert.equal(kneeling.duration.expiry, "turnEnd");
  assert.deepEqual(prone.statuses, ["prone"]);
  assert.notEqual(prone.img, icon, "only the effect that blocks Reactions carries the icon");
});
