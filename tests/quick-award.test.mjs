import test from "node:test";
import assert from "node:assert/strict";
import { relics } from "./foundry-stub.mjs";
import {
  TFRBuildSessionSummary,
  TFRFilterAffinityEvents,
  TFRPickVoiceLine,
  TFRSessionSummaryHtml,
  TFRVoiceCooldownOver
} from "../src/30-quick-award.js";

const girdle = relics.find(relic => relic.id === "girdle_unbroken");
const mantle = relics.find(relic => relic.id === "mantle_first_seer");

test("the event filter matches every word against label and category", () => {
  const events = girdle.affinityEvents;
  assert.equal(TFRFilterAffinityEvents(events, "").length, events.length);
  assert.deepEqual(TFRFilterAffinityEvents(events, "protected ally").map(event => event.id), [events.find(event => /Protected an ally/.test(event.label)).id]);
  assert.ok(TFRFilterAffinityEvents(events, "ALLY").length >= 2, "case does not matter");
  assert.deepEqual(TFRFilterAffinityEvents(events, "ally dragon"), [], "all words must match");
  const category = events[0].category.toLowerCase();
  assert.ok(TFRFilterAffinityEvents(events, category).some(event => event.id === events[0].id), "categories are searched too");
  assert.deepEqual(TFRFilterAffinityEvents(null, "x"), []);
});

test("a relic answers a good deed with approval and a bad one with reproach", () => {
  assert.ok(girdle.quotes.positive.includes(TFRPickVoiceLine(girdle, 20, 0)));
  assert.ok(girdle.quotes.negative.includes(TFRPickVoiceLine(girdle, -25, 0)));
  assert.equal(TFRPickVoiceLine(girdle, 20, 1), girdle.quotes.positive[1], "the seed picks the line");
  assert.equal(TFRPickVoiceLine(girdle, 20, 1 + girdle.quotes.positive.length), girdle.quotes.positive[1], "and wraps around");
  assert.equal(TFRPickVoiceLine({ quotes: {} }, 20, 0), "");
});

test("no voice line reveals the true name before the Final Form", () => {
  for (const relic of relics) {
    for (const delta of [10, -10]) {
      for (let seed = 0; seed < 6; seed++) {
        assert.ok(!TFRPickVoiceLine(relic, delta, seed, false).includes(relic.trueName.name), `${relic.id} ${delta} ${seed}`);
      }
    }
  }
});

test("a relic that has just spoken waits for the cooldown", () => {
  const minute = 60000;
  assert.equal(TFRVoiceCooldownOver(undefined, 1000, 10), true, "it has never spoken");
  assert.equal(TFRVoiceCooldownOver(0, 9 * minute, 10), true, "0 means never");
  assert.equal(TFRVoiceCooldownOver(minute, 10 * minute, 10), false);
  assert.equal(TFRVoiceCooldownOver(minute, 11 * minute, 10), true);
  assert.equal(TFRVoiceCooldownOver(minute, minute + 1, 0), true, "a cooldown of 0 never blocks");
});

const SINCE = 1000;
const world = () => ({
  girdle_unbroken: {
    value: 60,
    timeline: [
      { time: 500, value: 40, reason: "old entry; stage dormant → dormant" },
      { time: 1100, value: 60, reason: "+20 [Protection] Protected an ally; stage dormant → dormant", deed: "Protected an ally", delta: 20, shared: true },
      { time: 1200, value: 35, reason: "-25 [Violation] Bullied the weak; stage dormant → dormant", deed: "Bullied the weak", delta: -25, shared: false },
      { time: 1300, value: 60, reason: "Manual dashboard edit; stage dormant → dormant" },
      { time: 1400, value: 60, type: "Dream Sent", reason: "[Dream Sent] The Stone Weight" }
    ]
  },
  mantle_first_seer: {
    value: 310,
    timeline: [{ time: 1500, value: 310, reason: "+10 [Knowledge] Learned a new spell; stage dormant → awakened", deed: "Learned a new spell", delta: 10, shared: true }]
  },
  aegis_dawn: { value: 5, timeline: [{ time: 10, value: 5, reason: "before the session; stage dormant → dormant" }] }
});

test("the session summary reports each relic that changed, and only since the given time", () => {
  const rows = TFRBuildSessionSummary(relics, world(), SINCE);
  assert.deepEqual(rows.map(row => row.relicId).sort(), ["girdle_unbroken", "mantle_first_seer"]);
  const row = rows.find(candidate => candidate.relicId === "girdle_unbroken");
  assert.deepEqual([row.from, row.to], [40, 60], "from the last value before the session");
  assert.deepEqual(row.deeds, [{ label: "Protected an ally", delta: 20, shared: true }, { label: "Bullied the weak", delta: -25, shared: false }]);
  assert.deepEqual(row.manual, ["Manual dashboard edit"]);
  assert.deepEqual(row.narrative, ["[Dream Sent] The Stone Weight"]);
  assert.deepEqual(row.forms, []);
});

test("a relic first touched this session starts from the value before its first deed", () => {
  const row = TFRBuildSessionSummary(relics, world(), SINCE).find(candidate => candidate.relicId === "mantle_first_seer");
  assert.deepEqual([row.from, row.to], [300, 310]);
  assert.deepEqual(row.forms, ["dormant → awakened"]);
});

test("the summary page lists totals, marks unshared deeds and handles an empty session", () => {
  const html = TFRSessionSummaryHtml(TFRBuildSessionSummary(relics, world(), SINCE));
  assert.ok(html.includes(`${girdle.name}: 40 → 60 (+20)`));
  assert.ok(html.includes("+20 Protected an ally"));
  assert.ok(html.includes("-25 Bullied the weak") && html.includes("not in the journal"));
  assert.ok(html.includes(`${mantle.name}: 300 → 310 (+10)`));
  assert.ok(html.includes("dormant → awakened"));
  assert.ok(TFRSessionSummaryHtml(TFRBuildSessionSummary(relics, world(), 99999)).includes("No relic changed"));
});
