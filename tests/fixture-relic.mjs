/**
 * A made-up add-on relic for tests: the Girdle's text under another id and class, with the
 * definition features only add-on relics use (a save ability with damage dice, an own-turn avatar
 * rider, a class name with a space and a vowel, art in another module's folder).
 */
import { relics } from "./foundry-stub.mjs";
import { TFRRegisterRelic, TFR_RELIC_DEFINITIONS } from "../src/relics/index.js";

export const FIXTURE_ID = "fixture_relic";
export const FIXTURE_MODULE = "the-first-relics-fixture";

export function registerFixtureRelic() {
  const girdle = relics.find(relic => relic.id === "girdle_unbroken");
  const data = {
    ...structuredClone(girdle),
    id: FIXTURE_ID,
    name: "Sigil of the Fixture",
    class: "Oracle Knight",
    icon: `modules/${FIXTURE_MODULE}/art/icons/v1/sigil-fixture.webp`
  };
  const source = TFR_RELIC_DEFINITIONS.girdle_unbroken;
  const definition = {
    ...source,
    id: FIXTURE_ID,
    saveDcAbility: "int",
    abilities: {
      ...source.abilities,
      active4: { name: "Fixture Vise", type: "save", activation: "action", charges: 4, range: 60, target: "creature", save: "str", damage: { number: 8, denomination: 6, type: "force" } },
      avatar: { ...source.abilities.avatar, name: "Fixture Avatar" }
    },
    avatarRider: { on: "weapon", limit: "own-turn", dice: "1d8", type: "psychic" },
    passiveEffects: { 0: { changes: [["system.attributes.init.roll.bonus", "ADD", "+{bonus}"]], noteText: "Initiative is automated by the fixture." } },
    passiveTriggers: { 3: {} }
  };
  TFRRegisterRelic({ data, definition });
  return { data, definition };
}
