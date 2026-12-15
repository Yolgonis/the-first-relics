import test from "node:test";
import assert from "node:assert/strict";
import { relics } from "./foundry-stub.mjs";
import { TFRBearerJournalData, TFRBearerJournalHtml } from "../src/29-bearer-journal.js";

const girdle = relics.find(relic => relic.id === "girdle_unbroken");
const deed = (label, delta, shared = true) => ({ time: 1, value: 0, reason: `${delta} [Category] ${label}; stage dormant → dormant`, deed: label, delta, shared });

// A state that holds something of everything, including things the bearer must not see.
const state = () => ({
  value: 320,
  stage: "awakened",
  signatureUnlocked: false,
  notes: "GM NOTE: the villain owns the sister relic",
  requirements: { stand_after_true_defeat: true },
  dreamsSent: { stone_weight: 1000, war_drum: 2000 },
  memoriesUnlocked: { first_fall: true },
  timeline: [
    deed("Protected an ally while personally endangered", 20),
    { time: 2, value: 40, reason: "Manual dashboard edit; SECRET GM REASON" },
    deed("Used strength to bully or humiliate the weak", -25),
    deed("Held the line against stronger opposition", 25, false)
  ]
});

test("the journal shows what the relic has revealed", () => {
  const data = TFRBearerJournalData(girdle, state());
  assert.equal(data.name, "Girdle of the Unbroken");
  assert.equal(data.form, "awakened");
  assert.ok(data.image.endsWith("stages/girdle-unbroken/awakened.webp"));
  assert.equal(data.trueName, "");
  assert.equal(data.mood.name, "Demanding", "the mood for 300-499 Affinity");
  assert.deepEqual(data.dreams.map(dream => dream.title), ["The Stone Weight", "The War Drum"]);
  assert.deepEqual(data.memories.map(memory => memory.title), ["The First Fall"]);
  assert.deepEqual(data.deeds.map(entry => [entry.label, entry.approved]), [
    ["Used strength to bully or humiliate the weak", false],
    ["Protected an ally while personally endangered", true]
  ], "newest first, shared deeds only");
  assert.ok(data.voice, "the relic says something");
});

test("nothing the GM keeps to themself reaches the journal", () => {
  for (const options of [{}, { showAffinity: true }]) {
    const data = TFRBearerJournalData(girdle, state(), options);
    const everything = JSON.stringify(data) + TFRBearerJournalHtml(data);
    for (const secret of [
      "GM NOTE", "SECRET GM REASON", "Held the line", "Manual dashboard edit",
      ...girdle.hiddenRequirements.map(requirement => requirement.label),
      girdle.lore.origin, girdle.lore.hiddenSorrow,
      girdle.trueName.name,
      ...girdle.dreams.filter(dream => !["stone_weight", "war_drum"].includes(dream.id)).map(dream => dream.text),
      ...girdle.memories.filter(memory => memory.id !== "first_fall").map(memory => memory.text),
      girdle.personality.roleplayGuidance
    ]) assert.ok(!everything.includes(secret), `leaked: ${secret}`);
  }
});

test("Affinity numbers appear only when the world allows them", () => {
  const hidden = TFRBearerJournalData(girdle, state());
  assert.equal(hidden.affinity, null);
  assert.ok(hidden.deeds.every(entry => entry.delta === undefined));
  assert.ok(!/320|\+20|-25/.test(TFRBearerJournalHtml(hidden)));

  const shown = TFRBearerJournalData(girdle, state(), { showAffinity: true });
  assert.deepEqual(shown.affinity, { value: 320, next: { form: "exalted", at: 750 } });
  assert.deepEqual(shown.deeds.map(entry => entry.delta), [-25, 20]);
  assert.ok(TFRBearerJournalHtml(shown).includes("320 / 1000"));
  assert.ok(TFRBearerJournalHtml(shown).includes("Exalted at 750"));
  assert.ok(TFRBearerJournalHtml(shown).includes("</strong> Awakened</p>"), "form names are capitalized");
});

test("deeds can be switched off", () => {
  assert.deepEqual(TFRBearerJournalData(girdle, state(), { showDeeds: false }).deeds, []);
});

test("the true name stays sealed until the Final Form, even in a dream that speaks it", () => {
  const early = TFRBearerJournalData(girdle, { value: 800, dreamsSent: { kharok: 1 } });
  assert.equal(early.trueName, "");
  assert.ok(!JSON.stringify(early).includes("Kharok"));
  assert.equal(early.dreams.length, 1, "the dream is there, with the name sealed");

  const atThousandLocked = TFRBearerJournalData(girdle, { value: 1000, signatureUnlocked: false, dreamsSent: { kharok: 1 } });
  assert.equal(atThousandLocked.form, "exalted", "1000 Affinity with open requirements is still Exalted");
  assert.ok(!JSON.stringify(atThousandLocked).includes("Kharok"));

  const final = TFRBearerJournalData(girdle, { value: 1000, signatureUnlocked: true, dreamsSent: { kharok: 1 } });
  assert.equal(final.form, "final form");
  assert.equal(final.trueName, girdle.trueName.full);
  assert.equal(final.dreams[0].title, "Kharok");
});

test("a relic nobody has interacted with has an empty journal that still renders", () => {
  for (const relic of relics) {
    const data = TFRBearerJournalData(relic, {});
    assert.equal(data.form, "dormant", relic.id);
    assert.deepEqual([data.dreams, data.memories, data.deeds], [[], [], []], relic.id);
    assert.ok(data.mood, `${relic.id}: a mood for 0 Affinity`);
    const html = TFRBearerJournalHtml(data);
    assert.ok(html.includes("no dreams yet") && html.includes("no memories yet"), relic.id);
    assert.ok(!html.includes(relic.trueName.name), relic.id);
  }
});

test("the journal page carries the revealed text", () => {
  const html = TFRBearerJournalHtml(TFRBearerJournalData(girdle, state()));
  for (const text of ["Girdle of the Unbroken", "Demanding", "The Stone Weight", "The War Drum", "The First Fall", "Protected an ally while personally endangered", "It approved.", "It did not approve."]) {
    assert.ok(html.includes(text), `missing: ${text}`);
  }
});

test("the GM preview says it is the bearer's view; text is escaped", () => {
  const data = TFRBearerJournalData(girdle, state());
  assert.ok(TFRBearerJournalHtml(data, { preview: true }).includes("This is what the bearer sees"));
  assert.ok(!TFRBearerJournalHtml(data).includes("This is what the bearer sees"));
  data.deeds[0].label = "<script>alert(1)</script>";
  assert.ok(!TFRBearerJournalHtml(data).includes("<script>"));
  assert.ok(TFRBearerJournalHtml(data).includes("&lt;script&gt;"));
});
