import test from "node:test";
import assert from "node:assert/strict";
import "./foundry-stub.mjs";
import { TFRLoadCanonicalRelics } from "../src/00-core.js";
import { TFRCurrentModuleArt, TFRPassiveAutomationAny, TFRPassiveAutomationNote, TFR_PASSIVE_EFFECTS, TFR_PASSIVE_TRIGGERS } from "../src/04-items.js";
import * as api from "../src/extension-api.js";
import { TFRAllRelicEffectChanges } from "../src/dnd5e-contract.js";
import { TFR_RELIC_DEFINITIONS, TFRRegisterRelic } from "../src/relics/index.js";
import { FIXTURE_ID, registerFixtureRelic } from "./fixture-relic.mjs";

test("the extension API exports everything an add-on needs", () => {
  for (const name of ["TFRRegisterRelic", "TFRRegisterMovedArt", "TFR_SPELL_DAMAGE_PASSIVES", "TFR_COMBAT_START_PASSIVES", "TFR_SMOKE_SCENARIOS", "TFRSmokeKinds",
    "TFRActivePassiveItem", "TFRPassiveRelicBonus", "TFRPassiveChat", "TFRProficiency", "TFRApplyTempHp", "TFRFeatureWithUses", "TFRRegainFeatureUses", "TFRT", "TFREscapeHtml", "TFR_MODULE_ID"]) {
    assert.ok(api[name] !== undefined, name);
  }
  assert.ok(Array.isArray(api.TFR_SPELL_DAMAGE_PASSIVES) && Array.isArray(api.TFR_COMBAT_START_PASSIVES));
  for (const kind of ["feature", "rollItem", "regainOnCombat", "rollRider", "classSpellDamage", "damageTaken", "tempHpOnCast", "manual"]) assert.equal(typeof api.TFRSmokeKinds[kind], "function", kind);
});

test("a registered relic joins the shipped ones everywhere", async () => {
  assert.equal((await TFRLoadCanonicalRelics()).length, 12);
  assert.equal(TFR_PASSIVE_EFFECTS[FIXTURE_ID], undefined);
  registerFixtureRelic();

  const relics = await TFRLoadCanonicalRelics();
  assert.equal(relics.length, 13);
  assert.equal(relics.at(-1).id, FIXTURE_ID, "after the shipped relics");
  assert.ok(TFR_RELIC_DEFINITIONS[FIXTURE_ID]);
  assert.ok(TFR_PASSIVE_EFFECTS[FIXTURE_ID][0], "tables built at load are refreshed");
  assert.ok(TFR_PASSIVE_TRIGGERS[FIXTURE_ID][3]);
  assert.ok(TFRAllRelicEffectChanges().some(change => change.source.startsWith(FIXTURE_ID)), "its effects are part of the compatibility check");

  registerFixtureRelic();
  assert.equal((await TFRLoadCanonicalRelics()).length, 13, "registering twice does not duplicate it");
  relics[0].name = "changed";
  assert.notEqual((await TFRLoadCanonicalRelics())[0].name, "changed", "callers still get their own copy");
});

test("a relic needs data and a definition with the same id", () => {
  assert.throws(() => TFRRegisterRelic({ data: { id: "a" }, definition: { id: "b" } }), /same id/);
  assert.throws(() => TFRRegisterRelic({}), /same id/);
});

test("an add-on passive can carry its own automation note", () => {
  registerFixtureRelic();
  assert.equal(TFRPassiveAutomationNote(TFRPassiveAutomationAny(FIXTURE_ID, 0)), "Initiative is automated by the fixture.");
});

test("art in an add-on's folder is treated as module art, and moved files are followed", () => {
  assert.equal(TFRCurrentModuleArt("modules/the-first-relics-fixture/art/icons/v1/a.png"), "modules/the-first-relics-fixture/art/icons/v1/a.webp");
  assert.equal(TFRCurrentModuleArt("modules/another-module/art/icons/v1/a.png"), "modules/another-module/art/icons/v1/a.png");
  api.TFRRegisterMovedArt("modules/the-first-relics/art/icons/v1/old.webp", "modules/the-first-relics-fixture/art/icons/v1/new.webp");
  assert.equal(TFRCurrentModuleArt("modules/the-first-relics/art/icons/v1/old.webp"), "modules/the-first-relics-fixture/art/icons/v1/new.webp");
});
