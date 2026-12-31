import test from "node:test";
import assert from "node:assert/strict";
import { relics } from "./foundry-stub.mjs";
import { TFR_ACTIVITY_SLOTS } from "../src/00-core.js";
import { TFR_RELIC_DEFINITIONS } from "../src/relics/index.js";
import { renderAutomationMatrix } from "../tools/automation-matrix.mjs";
import fs from "node:fs";

// One consistency pass over every relic: the definition file (src/relics/) against itself and
// against the text in data/relics.json. A new or edited relic that breaks a rule fails here
// with the relic and slot named, instead of misbehaving in a world.

const ABILITIES = ["str", "dex", "con", "int", "wis", "cha"];
const DAMAGE_TYPES = ["acid", "bludgeoning", "cold", "fire", "force", "lightning", "necrotic", "piercing", "poison", "psychic", "radiant", "slashing", "thunder"];
const CHARGES = { active1: 1, active2: 2, active3: 3, active4: 4, avatar: 8, signature: 0 };
const EFFECT_MODES = ["ADD", "MULTIPLY", "OVERRIDE", "UPGRADE", "DOWNGRADE", "CUSTOM"];
const plain = html => String(html).replace(/<[^>]+>/g, "");
const each = fn => { for (const relic of relics) fn(relic, TFR_RELIC_DEFINITIONS[relic.id]); };
const context = { bonus: 3, add: "ADD", upgrade: "UPGRADE", override: "OVERRIDE", custom: "CUSTOM" };

test("ability definitions use known types, costs, targets and dice", () => {
  each((relic, definition) => {
    assert.ok(DAMAGE_TYPES.includes(definition.damageType), `${relic.id}: damage type ${definition.damageType}`);
    if (definition.saveDcAbility !== undefined) assert.ok(ABILITIES.includes(definition.saveDcAbility), `${relic.id}: saveDcAbility`);
    for (const [slot, ability] of Object.entries(definition.abilities)) {
      const where = `${relic.id} ${slot} (${ability.name})`;
      assert.ok(["utility", "damage", "heal", "save"].includes(ability.type), `${where}: type ${ability.type}`);
      assert.ok(["action", "bonus", "reaction", "special"].includes(ability.activation), `${where}: activation ${ability.activation}`);
      assert.ok(["self", "creature", "space"].includes(ability.target), `${where}: target ${ability.target}`);
      assert.equal(ability.charges, CHARGES[slot], `${where}: charges`);
      assert.ok(Number.isInteger(ability.range) && ability.range >= 0, `${where}: range`);
      if (ability.target === "self") assert.equal(ability.range, 0, `${where}: a self ability has no range`);
      if (ability.type === "save") assert.ok(ABILITIES.includes(ability.save), `${where}: save ability ${ability.save}`);
      else assert.equal(ability.save, undefined, `${where}: only save abilities name a save`);
      if (ability.type === "damage") assert.ok(ability.damage, `${where}: a damage ability needs damage`);
      if (ability.type === "heal") assert.ok(ability.healing, `${where}: a heal ability needs healing`);
      for (const dice of [ability.damage, ability.healing].filter(Boolean)) {
        if (dice.type !== undefined) assert.ok(DAMAGE_TYPES.includes(dice.type), `${where}: dice type ${dice.type}`);
        if (dice.formula) continue;
        assert.ok(Number.isInteger(dice.number) && dice.number > 0, `${where}: dice number`);
        assert.ok([4, 6, 8, 10, 12].includes(dice.denomination), `${where}: dice size d${dice.denomination}`);
      }
    }
  });
});

test("automation, effects and runtime tables only name real slots and passives", () => {
  each((relic, definition) => {
    for (const [label, table] of [["automation", definition.automation], ["abilityEffects", definition.abilityEffects(context)], ["runtime", definition.runtime({ mode: name => name })]]) {
      for (const slot of Object.keys(table || {})) assert.ok(TFR_ACTIVITY_SLOTS.includes(slot), `${relic.id} ${label}: unknown slot ${slot}`);
    }
    for (const [slot, changes] of Object.entries(definition.abilityEffects(context))) {
      for (const change of changes) {
        assert.ok(typeof change.key === "string" && change.key.includes("."), `${relic.id} ${slot}: effect key ${change.key}`);
        assert.ok(EFFECT_MODES.includes(change.mode), `${relic.id} ${slot}: effect mode ${change.mode}`);
        assert.ok(change.value !== undefined && change.value !== "", `${relic.id} ${slot}: effect value for ${change.key}`);
      }
    }
    for (const [index, passive] of Object.entries(definition.passiveEffects || {})) {
      assert.ok(Array.isArray(passive.changes) && passive.changes.length, `${relic.id} passive ${index}: changes`);
      for (const [key, mode, value] of passive.changes) {
        assert.ok(typeof key === "string" && key.includes("."), `${relic.id} passive ${index}: key ${key}`);
        assert.ok(EFFECT_MODES.includes(mode), `${relic.id} passive ${index}: mode ${mode}`);
        assert.ok(value !== undefined && value !== "", `${relic.id} passive ${index}: value for ${key}`);
      }
    }
    const both = Object.keys(definition.passiveEffects || {}).filter(index => index in (definition.passiveTriggers || {}));
    assert.deepEqual(both, [], `${relic.id}: a passive is either an Active Effect or a hook, not both`);
  });
});

test("the charge cost written in each feature matches its definition", () => {
  each((relic, definition) => {
    relic.features.actives.forEach((text, index) => {
      const cost = index + 1;
      assert.match(plain(text), new RegExp(`\\b${cost} charges?\\b`), `${relic.id} active${cost}: text should say ${cost} charge(s)`);
    });
    assert.match(plain(relic.features.avatar), /\b8 charges\b/, `${relic.id} avatar: text should say 8 charges`);
    assert.match(plain(relic.features.signature), /once per long rest/i, `${relic.id} signature: text should say once per long rest`);
  });
});

test("feature names in the text match the ability definitions", () => {
  const name = text => String(text).match(/<strong>(.*?)\.?<\/strong>/)?.[1];
  each((relic, definition) => {
    relic.features.actives.forEach((text, index) => {
      assert.equal(name(text), definition.abilities[`active${index + 1}`].name, `${relic.id} active${index + 1}`);
    });
    const passives = relic.features.passives.map(name);
    assert.ok(passives.every(Boolean), `${relic.id}: every passive starts with its name in <strong>`);
    assert.equal(new Set(passives).size, 4, `${relic.id}: passive names are unique`);
  });
});

test("dice written in a feature match the dice the activity rolls", () => {
  each((relic, definition) => {
    const texts = { ...Object.fromEntries(relic.features.actives.map((text, index) => [`active${index + 1}`, text])), avatar: relic.features.avatar, signature: relic.features.signature };
    for (const [slot, ability] of Object.entries(definition.abilities)) {
      const dice = ability.damage || ability.healing;
      if (!dice || dice.formula) continue;
      assert.ok(plain(texts[slot]).includes(`${dice.number}d${dice.denomination}`), `${relic.id} ${slot}: text should mention ${dice.number}d${dice.denomination}`);
    }
  });
});

test("moods, dreams and the signature ceremony follow the affinity scale", () => {
  each(relic => {
    const moods = relic.moodMap;
    assert.equal(moods[0].min, 0, `${relic.id}: moods start at 0`);
    assert.equal(moods.at(-1).max, 1000, `${relic.id}: moods end at 1000`);
    moods.slice(1).forEach((mood, index) => assert.equal(mood.min, moods[index].max + 1, `${relic.id}: no gap before ${mood.mood}`));
    assert.deepEqual(relic.affinity.moods, moods.map(mood => mood.mood), `${relic.id}: affinity.moods lists the mood map`);
    assert.deepEqual(relic.dreams.map(dream => [dream.stage, dream.affinityMin]), [["dormant", 100], ["awakened", 300], ["exalted", 750], ["signature", 1000]], `${relic.id}: dreams`);
    assert.equal(relic.trueName.full, `${relic.trueName.name}, ${relic.trueName.title}`, `${relic.id}: true name`);
    assert.ok(relic.signatureCeremony.text.at(-1).includes(relic.trueName.name), `${relic.id}: the ceremony ends on the true name`);
    for (const field of ["origin", "hiddenSorrow", "knownRumor", "appearanceDormant", "appearanceAwakened", "appearanceExalted", "appearanceSignature"]) {
      assert.ok(relic.lore[field]?.trim(), `${relic.id}: lore.${field}`);
    }
    for (const [kind, lines] of Object.entries(relic.quotes)) assert.ok(lines.length >= 3 && lines.every(line => line.trim()), `${relic.id}: quotes.${kind}`);
  });
});

test("avatar damage riders are well formed and the text agrees with them", () => {
  each((relic, definition) => {
    const rider = definition.avatarRider;
    if (!rider) return;
    assert.ok(["any", "weapon", "melee-weapon", "warlock", "attack-or-class-spell"].includes(rider.on), `${relic.id}: on ${rider.on}`);
    assert.ok(["turn", "own-turn"].includes(rider.limit), `${relic.id}: limit ${rider.limit}`);
    assert.ok(DAMAGE_TYPES.includes(rider.type), `${relic.id}: type ${rider.type}`);
    assert.ok(!!rider.level !== !!rider.dice, `${relic.id}: either a class level or dice`);
    if (rider.dice) assert.match(rider.dice, /^\d+d(4|6|8|10|12)$/, `${relic.id}: dice ${rider.dice}`);
    if (rider.on === "attack-or-class-spell") assert.ok(rider.classSpell, `${relic.id}: classSpell`);
    const text = plain(relic.features.avatar).toLowerCase();
    assert.ok(text.includes(rider.type), `${relic.id}: the avatar text names ${rider.type} damage`);
    assert.ok(text.includes(rider.dice || `${rider.level} level`), `${relic.id}: the avatar text states the amount`);
    assert.match(text, rider.limit === "own-turn" ? /once on each of your turns/ : /once per turn/, `${relic.id}: the avatar text states the limit`);
    const always = definition.abilityEffects(context).avatar || [];
    assert.ok(!always.some(change => change.key.includes("rolls.damage")), `${relic.id}: the rider replaces an always-on damage bonus`);
  });
});

test("an effect that lasts until the bearer's next turn is one round long and ends where the text says", () => {
  const checked = [];
  each((relic, definition) => {
    const runtime = definition.runtime({ mode: name => name });
    relic.features.actives.forEach((text, index) => {
      const spec = runtime[`active${index + 1}`];
      const where = plain(text).match(/until the (start|end) of your next turn/)?.[1];
      // An effect that only sets the module's own flags is a reminder icon; its length changes nothing.
      const changesActor = (definition.abilityEffects(context)[`active${index + 1}`] || []).some(change => change.key.startsWith("system."));
      if (!where || !(spec?.condition || ((spec?.targetEffect || spec?.selfEffect) && changesActor))) return;
      assert.deepEqual([spec.rounds, spec.expiry], [1, where === "end" ? "turnEnd" : undefined], `${relic.id} active${index + 1}`);
      checked.push(`${relic.id} active${index + 1}`);
    });
  });
  assert.deepEqual(checked, ["cloak_feywilds active4", "mantle_first_seer active1", "chains_patron active3", "crown_conqueror active2", "bands_inner_dragon active3", "vestments_first_saint active1"]);
});

test("docs/AUTOMATION.md matches the definitions", () => {
  const current = fs.readFileSync(new URL("../docs/AUTOMATION.md", import.meta.url), "utf8");
  assert.equal(current, renderAutomationMatrix(), "run node tools/automation-matrix.mjs");
});
