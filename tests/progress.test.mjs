import test from "node:test";
import assert from "node:assert/strict";
import { relics } from "./foundry-stub.mjs";
import {
  TFRDescribeStageChange,
  TFRNormalizeRelicState,
  TFRReadProgressSnapshot,
  TFRRelicCopyIsAtStage,
  TFROpenSignatureRequirements,
  TFRSignatureUnlocked
} from "../src/06-relic-state.js";

const girdle = relics.find(relic => relic.id === "girdle_unbroken");
const ids = relics.map(relic => relic.id);
const form = (stage, signatureUnlocked = false) => ({ stage, signatureUnlocked });

test("an awakening is described by what the bearer gains", () => {
  const change = TFRDescribeStageChange(girdle, form("dormant"), form("awakened"));
  assert.equal(change.changed, true);
  assert.equal(change.rising, true);
  assert.deepEqual([change.from, change.to], ["dormant", "awakened"]);
  assert.deepEqual(change.bonus, [1, 2]);
  assert.deepEqual(change.charges, [3, 6]);
  assert.deepEqual(change.gained, ["Refuse the Fall", "Earthshaker Leap"]);
  assert.deepEqual(change.lost, []);
  assert.equal(change.revealsTrueName, false);
});

test("the Final Form reveals the true name and raises bonus and charges", () => {
  const change = TFRDescribeStageChange(girdle, form("exalted"), form("exalted", true));
  assert.equal(change.changed, true);
  assert.equal(change.rising, true);
  assert.deepEqual([change.from, change.to], ["exalted", "final form"]);
  assert.deepEqual(change.bonus, [3, 5]);
  assert.deepEqual(change.charges, [10, 15]);
  assert.equal(change.gained.length, 1, "the signature ability");
  assert.equal(change.revealsTrueName, true);
});

test("falling back is described by what the bearer loses", () => {
  const change = TFRDescribeStageChange(girdle, form("exalted"), form("dormant"));
  assert.equal(change.rising, false);
  assert.deepEqual(change.bonus, [3, 1]);
  assert.deepEqual(change.gained, []);
  assert.equal(change.lost.length, 3, "two Awakened abilities and the avatar");
});

test("an affinity change inside one form is not a form change", () => {
  assert.equal(TFRDescribeStageChange(girdle, form("awakened"), form("awakened")).changed, false);
});

test("a copy already at the target form is left alone", () => {
  const item = (stage, signatureUnlocked) => ({ flags: { "the-first-relics": { stage, signatureUnlocked } } });
  assert.equal(TFRRelicCopyIsAtStage(item("awakened", false), "awakened", false), true);
  assert.equal(TFRRelicCopyIsAtStage(item("awakened", false), "exalted", false), false);
  assert.equal(TFRRelicCopyIsAtStage(item("exalted", false), "exalted", true), false, "Final Form needs a rebuild");
  assert.equal(TFRRelicCopyIsAtStage(item(undefined, undefined), "dormant", false), true, "an unflagged copy counts as Dormant");
});

test("progress entries are completed and made consistent", () => {
  const state = TFRNormalizeRelicState({ value: 1200, stage: "dormant", timeline: "broken", requirements: [1], custom: "kept" });
  assert.equal(state.value, 1000);
  assert.equal(state.stage, "exalted");
  assert.equal(state.signatureUnlocked, false, "1000 Affinity alone does not unlock the Final Form");
  assert.equal(TFRNormalizeRelicState({ value: 1000, signatureUnlocked: true }).signatureUnlocked, true, "a saved unlock is kept");
  assert.equal(TFRNormalizeRelicState({ value: 900, signatureUnlocked: true }).signatureUnlocked, false, "but not below 1000");
  assert.deepEqual(state.timeline, []);
  assert.deepEqual(state.requirements, {});
  assert.deepEqual(state.dreamsSent, {});
  assert.equal(state.custom, "kept");
  assert.equal(TFRNormalizeRelicState({ value: -5 }).value, 0);
  assert.equal(TFRNormalizeRelicState({ value: 420 }).stage, "awakened");
  assert.equal(TFRNormalizeRelicState(undefined).stage, "dormant");
  assert.equal(TFRNormalizeRelicState({ value: 0, mood: "Watching" }).mood, "Watching", "a saved mood survives an export and import");
  assert.equal(TFRNormalizeRelicState({ value: 900 }).mood, "Resonating", "a missing mood is derived");
});

test("an exported snapshot is read back, normalized, and unknown relics are reported", () => {
  const snapshot = {
    module: "the-first-relics",
    format: 1,
    relicState: {
      girdle_unbroken: { value: 320, timeline: [{ time: 1, value: 320, reason: "test" }], memoriesUnlocked: { first_fall: true } },
      removed_relic: { value: 50 }
    }
  };
  for (const input of [snapshot, JSON.stringify(snapshot)]) {
    const read = TFRReadProgressSnapshot(input, ids);
    assert.equal(read.ok, true);
    assert.deepEqual(read.relics, ["girdle_unbroken"]);
    assert.deepEqual(read.unknown, ["removed_relic"]);
    assert.equal(read.relicState.girdle_unbroken.stage, "awakened");
    assert.equal(read.relicState.girdle_unbroken.timeline.length, 1);
    assert.deepEqual(read.relicState.girdle_unbroken.memoriesUnlocked, { first_fall: true });
  }
});

test("files that are not a progress export are refused", () => {
  assert.equal(TFRReadProgressSnapshot("{ not json", ids).ok, false);
  assert.equal(TFRReadProgressSnapshot({ module: "another-module", relicState: {} }, ids).ok, false);
  assert.equal(TFRReadProgressSnapshot({ module: "the-first-relics" }, ids).ok, false);
  assert.equal(TFRReadProgressSnapshot({ module: "the-first-relics", relicState: [] }, ids).ok, false);
  assert.match(TFRReadProgressSnapshot(null, ids).error, /not a First Relics progress export/);
});

test("the Final Form needs 1000 Affinity and every hidden requirement", () => {
  const all = Object.fromEntries(girdle.hiddenRequirements.map(requirement => [requirement.id, true]));
  const others = girdle.hiddenRequirements.filter(requirement => requirement.id !== "reach_1000");
  assert.equal(TFRSignatureUnlocked(girdle, { value: 1000, requirements: {} }), false);
  assert.deepEqual(TFROpenSignatureRequirements(girdle, { value: 1000, requirements: {} }).map(requirement => requirement.id), others.map(requirement => requirement.id));
  assert.equal(TFRSignatureUnlocked(girdle, { value: 1000, requirements: all }), true);
  assert.equal(TFRSignatureUnlocked(girdle, { value: 999, requirements: all }), false, "requirements alone are not enough");

  const allButOne = { ...all, [others.at(-1).id]: false };
  assert.equal(TFRSignatureUnlocked(girdle, { value: 1000, requirements: allButOne }), false);
  assert.deepEqual(TFROpenSignatureRequirements(girdle, { value: 1000, requirements: allButOne }).map(requirement => requirement.id), [others.at(-1).id]);

  const withoutReach = { ...all };
  delete withoutReach.reach_1000;
  assert.equal(TFRSignatureUnlocked(girdle, { value: 1000, requirements: withoutReach }), true, "reaching 1000 is met by the Affinity itself");
});

test("an unlocked Final Form is kept while Affinity stays at 1000", () => {
  assert.equal(TFRSignatureUnlocked(girdle, { value: 1000, requirements: {} }, true), true, "worlds that unlocked it before requirements gated it");
  assert.equal(TFRSignatureUnlocked(girdle, { value: 999, requirements: {} }, true), false, "falling below 1000 loses it");
});

test("every relic has requirements beyond reaching 1000 Affinity", () => {
  for (const relic of relics) {
    assert.equal(relic.hiddenRequirements[0].id, "reach_1000", relic.id);
    assert.ok(TFROpenSignatureRequirements(relic, { value: 1000 }).length >= 4, relic.id);
  }
});
