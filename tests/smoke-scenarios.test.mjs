import test from "node:test";
import assert from "node:assert/strict";
import { relics } from "./foundry-stub.mjs";
import { TFR_PASSIVE_TRIGGERS } from "../src/04-items.js";
import { TFRUnmappedSmokePassives, TFR_SMOKE_SCENARIOS } from "../src/28-smoke-test.js";

// The smoke test itself runs only inside Foundry. These tests keep its scenario table complete
// and well formed, so a new hook-driven passive cannot ship without a live check or a stated reason.

test("every hook-driven passive has a smoke scenario or a manual reason", () => {
  assert.deepEqual(TFRUnmappedSmokePassives(), []);
});

test("scenarios only exist for real hook-driven passives", () => {
  for (const [relicId, scenarios] of Object.entries(TFR_SMOKE_SCENARIOS)) {
    assert.ok(relics.some(relic => relic.id === relicId), `unknown relic ${relicId}`);
    for (const index of Object.keys(scenarios)) {
      assert.ok(TFR_PASSIVE_TRIGGERS[relicId]?.[index], `${relicId} passive ${Number(index) + 1} is not hook-driven`);
    }
  }
});

test("scenarios are well formed", () => {
  for (const [relicId, scenarios] of Object.entries(TFR_SMOKE_SCENARIOS)) {
    for (const [index, scenario] of Object.entries(scenarios)) {
      const where = `${relicId} passive ${Number(index) + 1}`;
      assert.ok(["rolls", "casts", "combat", "manual"].includes(scenario.phase), `${where}: phase ${scenario.phase}`);
      if (scenario.phase === "manual") assert.ok(scenario.reason, `${where}: a manual scenario says why`);
      else assert.equal(typeof scenario.run, "function", `${where}: run`);
      for (const item of scenario.items || []) {
        assert.ok(item.name && ["feat", "spell"].includes(item.type), `${where}: item ${item.name}`);
        for (const id of Object.keys(item.system.activities || {})) assert.equal(id.length, 16, `${where}: activity ids are 16 characters (${id})`);
      }
    }
  }
});

test("only a few passives are left to manual checks", () => {
  const manual = Object.values(TFR_SMOKE_SCENARIOS).flatMap(scenarios => Object.values(scenarios)).filter(scenario => scenario.phase === "manual");
  assert.ok(manual.length <= 2, `${manual.length} manual scenarios`);
});
