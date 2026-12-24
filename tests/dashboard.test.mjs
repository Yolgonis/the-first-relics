import test from "node:test";
import assert from "node:assert/strict";
import { relics } from "./foundry-stub.mjs";
import { TFRRenderDashboardSecrets } from "../src/09-dashboard.js";

test("the Secrets tab lists every requirement, dream and memory of every relic", () => {
  for (const relic of relics) {
    const html = TFRRenderDashboardSecrets(relic, { value: 0 });
    for (const { id } of relic.hiddenRequirements) {
      assert.equal(html.includes(`data-req-id="${id}"`), id !== "reach_1000", `${relic.id}: ${id}`);
    }
    for (const { id } of relic.dreams) assert.ok(html.includes(`data-dream-id="${id}"`), `${relic.id}: ${id}`);
    for (const { id } of relic.memories) assert.ok(html.includes(`data-memory-id="${id}"`), `${relic.id}: ${id}`);
  }
});

test("completed requirements are ticked, and 1000 Affinity ticks its own", () => {
  const relic = relics.find(entry => entry.id === "blood_first_dragon");
  const ticks = state => (TFRRenderDashboardSecrets(relic, state).match(/ checked>/g) || []).length;
  assert.equal(ticks({ value: 999 }), 0);
  assert.equal(ticks({ value: 1000, requirements: { win_while_frightened: true } }), 2);
});
