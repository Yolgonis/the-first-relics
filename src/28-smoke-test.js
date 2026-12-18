import "./27-passive-triggers.js"; // keeps the original load order
import { TFRLoadRelics, TFRNotifyWarn, TFRT, TFR_MODULE_ID, TFR_VERSION } from "./00-core.js";
import { TFRBuildItem, TFRPassiveName, TFR_PASSIVE_TRIGGERS } from "./04-items.js";
import { TFREscapeHtml } from "./08-affinity-events.js";
import { TFRAvatarRiderPart } from "./27-passive-triggers.js";
import { TFRCheckDnd5eContract } from "./dnd5e-contract.js";
import { TFR_RELIC_DEFINITIONS } from "./relics/index.js";

// Live compatibility smoke test.
//
// The unit tests run outside Foundry, so they cannot notice that a system update stopped firing a
// hook or changed what it passes. This test can: for every hook-driven passive it builds a
// throwaway character carrying the relic, runs the real dnd5e workflow (rolling damage, applying
// damage, starting combat, casting, resting) and checks the outcome. Everything it creates lives in
// its own folder and is deleted afterwards; campaign actors are never touched.
//
// Every passive listed in a relic's `passiveTriggers` needs an entry in TFR_SMOKE_SCENARIOS
// (a test checks this). A passive that cannot be exercised without a GM decision or tokens on a
// scene is listed as `manual` with the reason.

const SMOKE_FOLDER = "The First Relics — Smoke Test";
const SMOKE_BONUS = 3;   // relic bonus of the Exalted relics the test builds
const SMOKE_MOD = 3;     // every ability score is 16

/** A class feature with limited uses, some of them spent. */
const feature = (identifier, max = 3, spent = 2) => ({
  name: `Smoke feature (${identifier})`, type: "feat", system: { identifier, uses: { max: String(max), spent } }
});

/** A spell or feature with one activity of the given kind. */
function rollItem(key, { type = "spell", identifier = key, sourceItem = "", level = 1, method = "spell", kind = "damage", dice = [1, 10], damageType = "fire" } = {}) {
  const id = `tfrsmk${key}`.replace(/[^a-z0-9]/gi, "").padEnd(16, "0").slice(0, 16);
  const activity = { _id: id, type: kind, name: `Smoke ${kind}` };
  if (kind === "damage") activity.damage = { parts: [{ number: dice[0], denomination: dice[1], types: [damageType] }] };
  if (kind === "heal") activity.healing = { number: dice[0], denomination: dice[1], types: ["healing"] };
  const system = { identifier, activities: { [id]: activity } };
  if (type === "spell") Object.assign(system, { level, method, sourceItem });
  return { name: `Smoke ${key}`, type, system };
}

const passed = detail => ({ status: "passed", detail });
const failed = detail => ({ status: "failed", detail });

// ---- Scenario kinds: each returns { items?, actor?, phase, run(lab) } ----

/** One use of a class feature comes back when combat starts. */
const regainOnCombat = (identifier, { max = 3, spent = 2, expectSpent = 1 } = {}) => ({
  items: [feature(identifier, max, spent)],
  phase: "combat",
  run: async lab => {
    const read = () => Number(lab.item(`Smoke feature (${identifier})`)?.system.uses.spent);
    const ok = await lab.waitFor(() => read() === expectSpent);
    return ok ? passed(`${identifier}: spent uses ${spent} → ${read()}`) : failed(`${identifier}: spent uses stayed at ${read()}, expected ${expectSpent}`);
  }
});

/** A damage or healing roll of an item gains a rider; `expect` is a regular expression for the formula. */
const rollRider = (key, options, expect) => ({
  items: [rollItem(key, options)],
  phase: "rolls",
  run: async lab => {
    const formula = await lab.rollFormula(`Smoke ${key}`);
    return expect.test(formula) ? passed(`formula: ${formula}`) : failed(`formula was "${formula}", expected to match ${expect}`);
  }
});

/** Once per turn, a class spell's damage gains ability modifier + relic bonus. */
const classSpellDamage = sourceClass => rollRider(`${sourceClass}spell`, { sourceItem: `class:${sourceClass}` }, new RegExp(`^1d10 \\+ ${SMOKE_MOD + SMOKE_BONUS}$`));

/** Damage applied to the bearer is changed before it is calculated. */
const damageTaken = (damages, check, { raging = false } = {}) => ({
  phase: "rolls",
  raging,
  run: async lab => {
    const result = lab.actor.calculateDamage(damages.map(damage => ({ ...damage })), {});
    const values = result.map(damage => Math.abs(Number(damage.value)));
    const expected = check(lab);
    return JSON.stringify(values) === JSON.stringify(expected)
      ? passed(`damage ${damages.map(d => `${d.value} ${d.type}`).join(", ")} → ${values.join(", ")}`)
      : failed(`damage ${damages.map(d => `${d.value} ${d.type}`).join(", ")} became ${values.join(", ")}, expected ${expected.join(", ")}`);
  }
});

/** Casting a spell (a utility activity, so nothing is rolled) gives temporary hit points. */
const tempHpOnCast = (key, options, expected) => ({
  items: [rollItem(key, { kind: "utility", ...options })],
  phase: "casts",
  run: async lab => {
    await lab.actor.update({ "system.attributes.hp.temp": 0 });
    await lab.use(`Smoke ${key}`);
    const want = expected(lab);
    const ok = await lab.waitFor(() => Number(lab.actor.system.attributes.hp.temp) === want);
    return ok ? passed(`temporary hit points: ${want}`) : failed(`temporary hit points were ${Number(lab.actor.system.attributes.hp.temp) || 0}, expected ${want}`);
  }
});

const manual = reason => ({ phase: "manual", reason });

/**
 * relic id -> passive index -> scenario. Passives that are always-on Active Effects are covered by
 * the compatibility check instead; GM-adjudicated passives have nothing to exercise.
 */
export const TFR_SMOKE_SCENARIOS = {
  aegis_dawn: {
    0: regainOnCombat("second-wind"),
    3: {
      phase: "rolls",
      run: async lab => {
        await lab.actor.update({ "system.attributes.hp.value": 0 });
        const hp = Number(lab.actor.system.attributes.hp.value);
        if (hp !== 1) return failed(`dropping to 0 left the bearer at ${hp} hit points, expected 1`);
        const recorded = await lab.waitFor(() => lab.relic.getFlag(TFR_MODULE_ID, "passiveUses.p3") === true);
        if (!recorded) return failed("the bearer stayed at 1 hit point but the once-per-long-rest use was not recorded");
        await lab.actor.longRest({ dialog: false, chat: false, advanceTime: false, newDay: false });
        const cleared = await lab.waitFor(() => !lab.relic.getFlag(TFR_MODULE_ID, "passiveUses"));
        return cleared ? passed("0 → 1 hit point, use recorded, and a long rest cleared it") : failed("0 → 1 hit point worked, but a long rest did not clear the recorded use");
      }
    }
  },
  bands_inner_dragon: {
    2: {
      phase: "combat",
      run: async lab => {
        await lab.actor.update({ "system.attributes.hp.temp": 0 });
        // Not nextRound(): that advances the world clock, and the campaign's time must not move.
        await lab.combat.update({ round: lab.combat.round + 1, turn: 0 });
        const want = SMOKE_MOD + SMOKE_BONUS;
        const ok = await lab.waitFor(() => Number(lab.actor.system.attributes.hp.temp) === want);
        return ok ? passed(`temporary hit points at the start of the turn: ${want}`) : failed(`temporary hit points were ${Number(lab.actor.system.attributes.hp.temp) || 0} at the start of the turn, expected ${want}`);
      }
    }
  },
  blood_first_dragon: {
    0: regainOnCombat("font-of-magic", { max: 5, spent: 5, expectSpent: 5 - SMOKE_BONUS }),
    3: classSpellDamage("sorcerer")
  },
  chains_patron: {
    0: rollRider("warlockspell", { sourceItem: "class:warlock" }, new RegExp(`^1d10 \\+ ${SMOKE_BONUS}$`)),
    1: {
      actor: { "system.spells.pact": { value: 0, override: 1 } },
      phase: "combat",
      run: async lab => {
        const ok = await lab.waitFor(() => Number(lab.actor.system.spells.pact.value) === 1);
        return ok ? passed("Pact Magic slots 0 → 1") : failed(`Pact Magic slots stayed at ${lab.actor.system.spells.pact.value}`);
      }
    },
    2: tempHpOnCast("pactspell", { method: "pact", sourceItem: "class:warlock" }, () => SMOKE_BONUS)
  },
  cloak_feywilds: {
    0: {
      phase: "casts",
      run: async lab => {
        let begin;
        const id = Hooks.on("dnd5e.preUseActivity", (activity, usage) => { if (activity.item?.parent === lab.actor) begin = usage?.concentration?.begin; });
        try { await lab.use("Smoke huntersmark", { concentration: { begin: true } }); } finally { Hooks.off("dnd5e.preUseActivity", id); }
        return begin === false ? passed("casting Hunter's Mark does not begin concentration") : failed(`concentration.begin was ${begin} when Hunter's Mark was cast, expected false`);
      }
    },
    1: tempHpOnCast("huntersmark", { identifier: "hunters-mark" }, () => SMOKE_MOD + SMOKE_BONUS),
    2: rollRider("huntersmarkdamage", { identifier: "hunters-mark", dice: [1, 6], damageType: "force" }, /^1d8$/)
  },
  cloak_shadowfell: {
    0: rollRider("sneakattack", { type: "feat", identifier: "sneak-attack", dice: [3, 4], damageType: "piercing" }, /^3d4 \+ 1d6$/),
    1: damageTaken([{ type: "slashing", value: 10 }], () => [10 - SMOKE_MOD - SMOKE_BONUS]),
    3: {
      phase: "combat",
      needs: ["midi-qol", "dae"],
      run: async lab => {
        const ok = await lab.waitFor(() => lab.actor.effects.some(effect => effect.getFlag(TFR_MODULE_ID, "passiveTrigger") === "unseenHunter"));
        return ok ? passed("first-attack effect created when combat started") : failed("no first-attack effect was created when combat started");
      }
    }
  },
  crown_conqueror: {
    0: rollRider("divinesmite", { identifier: "divine-smite", dice: [2, 6], damageType: "radiant" }, new RegExp(`^2d6 \\+ 1d8(\\[radiant\\])? \\+ ${SMOKE_BONUS}$`)),
    1: manual("The GM chooses the allies in a dialog when combat starts."),
    2: regainOnCombat("lay-on-hands", { max: 20, spent: 20, expectSpent: 20 - 5 * SMOKE_BONUS })
  },
  girdle_unbroken: {
    0: damageTaken([{ type: "fire", value: 10 }, { type: "slashing", value: 20 }], () => [5, 20 - SMOKE_BONUS], { raging: true }),
    1: regainOnCombat("rage"),
    2: damageTaken([{ type: "slashing", value: 10 }], () => [10 - SMOKE_BONUS], { raging: true })
  },
  heart_yggdrasil: {
    0: damageTaken([{ type: "healing", value: 5 }], lab => [5 + lab.prof]),
    1: regainOnCombat("wild-shape"),
    2: manual("Needs the bearer's and an ally's tokens within 30 feet on a scene."),
    3: classSpellDamage("druid")
  },
  lyre_first_song: {
    0: regainOnCombat("bardic-inspiration"),
    3: classSpellDamage("bard")
  },
  mantle_first_seer: {
    1: tempHpOnCast("wizardcast", { sourceItem: "class:wizard" }, lab => lab.prof + SMOKE_BONUS),
    2: {
      actor: { "system.spells.spell1": { value: 0, override: 2 } },
      phase: "combat",
      run: async lab => {
        const ok = await lab.waitFor(() => Number(lab.actor.system.spells.spell1.value) === 1);
        return ok ? passed("level 1 spell slots 0 → 1") : failed(`level 1 spell slots stayed at ${lab.actor.system.spells.spell1.value}`);
      }
    },
    3: classSpellDamage("wizard")
  },
  vestments_first_saint: {
    1: rollRider("healing", { kind: "heal", dice: [2, 4] }, /^2d4 \+ (\d+)$/),
    2: regainOnCombat("channel-divinity-cleric"),
    3: classSpellDamage("cleric")
  }
};

/**
 * The scenario builders, for add-on relics that add their own entries to TFR_SMOKE_SCENARIOS.
 * SMOKE_BONUS is the relic bonus of the Exalted test relic, SMOKE_MOD every ability modifier.
 */
export const TFRSmokeKinds = { feature, rollItem, regainOnCombat, rollRider, classSpellDamage, damageTaken, tempHpOnCast, manual, passed, failed, SMOKE_BONUS, SMOKE_MOD };

/** Passives that have a hook but no scenario, as "relicId passive N". Empty when coverage is complete. */
export function TFRUnmappedSmokePassives() {
  const unmapped = [];
  for (const [relicId, passives] of Object.entries(TFR_PASSIVE_TRIGGERS)) {
    for (const index of Object.keys(passives)) {
      if (!TFR_SMOKE_SCENARIOS[relicId]?.[index]) unmapped.push(`${relicId} passive ${Number(index) + 1}`);
    }
  }
  return unmapped;
}

// ---- Running ----

/**
 * Deletes the test's combats, characters, folder and chat messages. `messagesBefore` is the set of
 * message ids that existed before the run: of the newer ones, those spoken by a test character
 * are deleted, and so are this user's empty, speakerless cards (round markers other modules post
 * for the test combats).
 */
async function TFRDeleteSmokeLeftovers(messagesBefore = null) {
  for (const combat of game.combats.filter(candidate => candidate.getFlag(TFR_MODULE_ID, "smokeTest"))) await combat.delete();
  const folder = game.folders.find(candidate => candidate.type === "Actor" && candidate.name === SMOKE_FOLDER);
  const actorIds = game.actors.filter(actor => actor.getFlag(TFR_MODULE_ID, "smokeTest")).map(actor => actor.id);
  const blank = message => !message.speaker?.actor && !message.speaker?.token && !String(message.content || "").replace(/<[^>]+>/g, "").trim();
  const messageIds = game.messages.filter(message => actorIds.includes(message.speaker?.actor)
    || (messagesBefore && !messagesBefore.has(message.id) && message.author?.id === game.user.id && blank(message))).map(message => message.id);
  if (messageIds.length) await ChatMessage.deleteDocuments(messageIds);
  if (actorIds.length) await Actor.deleteDocuments(actorIds);
  if (folder) await folder.delete();
}

async function TFRRunRelicSmoke(relic, index, scenarios, folder) {
  const rows = [];
  const row = (passiveIndex, outcome) => rows.push({
    relic: relic.name,
    passive: TFRPassiveName(relic.features.passives[passiveIndex]) || `Passive ${Number(passiveIndex) + 1}`,
    ...outcome
  });

  const runnable = [];
  for (const [passiveIndex, scenario] of Object.entries(scenarios)) {
    if (scenario.phase === "manual") row(passiveIndex, { status: "manual", detail: scenario.reason });
    else if ((scenario.needs || []).some(id => !game.modules.get(id)?.active)) row(passiveIndex, { status: "skipped", detail: `Needs ${scenario.needs.join(" and ")}.` });
    // Using an activity needs the game canvas; with "Disable Game Canvas" on, dnd5e cannot run it.
    else if (scenario.phase === "casts" && !globalThis.canvas?.ready) row(passiveIndex, { status: "skipped", detail: "Needs the game canvas (it is disabled or no scene is loaded)." });
    else runnable.push([passiveIndex, scenario]);
  }
  if (!runnable.length) return rows;

  let actor = null;
  let combat = null;
  try {
    const abilities = Object.fromEntries(["str", "dex", "con", "int", "wis", "cha"].map(key => [key, { value: 10 + 2 * SMOKE_MOD }]));
    const actorData = foundry.utils.mergeObject({
      name: `TFR Smoke — ${relic.name}`,
      type: "character",
      folder: folder.id,
      flags: { [TFR_MODULE_ID]: { smokeTest: true } },
      system: { abilities, attributes: { hp: { value: 30, max: 30, temp: 0 } } }
    }, foundry.utils.expandObject(Object.assign({}, ...runnable.map(([, scenario]) => scenario.actor || {}))));
    actor = await Actor.create(actorData, { renderSheet: false });

    const relicData = TFRBuildItem(relic, "exalted", index, false);
    relicData.system.equipped = true;
    relicData.system.attuned = true;
    const extra = new Map();
    for (const [, scenario] of runnable) for (const item of scenario.items || []) extra.set(item.name, item);
    await actor.createEmbeddedDocuments("Item", [relicData, ...extra.values()], { renderSheet: false });
    if (runnable.some(([, scenario]) => scenario.raging)) await actor.createEmbeddedDocuments("ActiveEffect", [{ name: "Rage", img: "icons/svg/aura.svg" }]);

    const lab = {
      actor,
      get relic() { return actor.items.find(item => item.getFlag(TFR_MODULE_ID, "relicId") === relic.id); },
      get prof() { return Number(actor.system.attributes.prof) || 0; },
      combat: null,
      item: name => actor.items.getName(name),
      waitFor: async (condition, timeout = 4000) => {
        const end = Date.now() + timeout;
        while (Date.now() < end) {
          try { if (condition()) return true; } catch (error) { /* keep waiting */ }
          await new Promise(resolve => setTimeout(resolve, 100));
        }
        return false;
      },
      rollFormula: async name => {
        const activity = actor.items.getName(name).system.activities.contents[0];
        const rolls = await activity.rollDamage({}, { configure: false }, { create: false });
        return (rolls || []).map(roll => roll.formula).join(" ; ");
      },
      use: async (name, usage = {}) => actor.items.getName(name).system.activities.contents[0]
        .use({ consume: false, ...usage }, { configure: false }, { create: false })
    };

    const phase = async name => {
      for (const [passiveIndex, scenario] of runnable.filter(([, candidate]) => candidate.phase === name)) {
        try {
          row(passiveIndex, await Promise.race([
            scenario.run(lab),
            new Promise(resolve => setTimeout(() => resolve(failed("timed out after 20 seconds")), 20000))
          ]));
        } catch (error) {
          row(passiveIndex, failed(`threw: ${error?.message || error}`));
        }
      }
    };

    await phase("rolls");
    await phase("casts");
    if (runnable.some(([, scenario]) => scenario.phase === "combat")) {
      await actor.update({ "system.attributes.hp.temp": 0, "system.attributes.hp.value": 30 });
      combat = await Combat.create({ flags: { [TFR_MODULE_ID]: { smokeTest: true } } });
      await combat.createEmbeddedDocuments("Combatant", [{ actorId: actor.id, initiative: 10 }]);
      await combat.startCombat();
      lab.combat = combat;
      await phase("combat");
    }
  } catch (error) {
    rows.push({ relic: relic.name, passive: "(setup)", status: "failed", detail: `Could not build the test character: ${error?.message || error}` });
  } finally {
    try { if (combat) await combat.delete(); } catch (error) { console.warn("The First Relics | Could not delete a smoke test combat.", error); }
  }
  return rows;
}

/** The item whose damage roll a rider should attach to. */
function TFRAvatarRiderSource(rider) {
  if (rider.on === "weapon" || rider.on === "melee-weapon") {
    const id = "tfrsmkweapon0000";
    return {
      name: "Smoke weapon",
      type: "weapon",
      system: {
        type: { value: "simpleM" },
        damage: { base: { number: 1, denomination: 6, types: ["slashing"] } },
        activities: { [id]: { _id: id, type: "attack", name: "Smoke attack", attack: { type: { value: "melee", classification: "weapon" } }, damage: { includeBase: true, parts: [] } } }
      }
    };
  }
  if (rider.on === "warlock") return rollItem("eldritchblast", { identifier: "eldritch-blast", level: 0 });
  if (rider.on === "attack-or-class-spell") return rollItem("classspell", { sourceItem: `class:${rider.classSpell}` });
  return rollItem("anydamage");
}

/** Checks a relic's avatar damage rider: with the avatar effect on a test character, a qualifying damage roll gains it. */
async function TFRRunAvatarRiderSmoke(relic, index, folder) {
  const rider = TFR_RELIC_DEFINITIONS[relic.id]?.avatarRider;
  if (!rider) return [];
  const result = outcome => [{ relic: relic.name, passive: "Avatar damage rider", ...outcome }];
  try {
    const actor = await Actor.create({
      name: `TFR Smoke — ${relic.name} (avatar)`,
      type: "character",
      folder: folder.id,
      flags: { [TFR_MODULE_ID]: { smokeTest: true } }
    }, { renderSheet: false });
    const relicData = TFRBuildItem(relic, "exalted", index, false);
    relicData.system.equipped = true;
    relicData.system.attuned = true;
    const source = TFRAvatarRiderSource(rider);
    const items = [relicData, source];
    if (rider.level) items.unshift({ name: `Smoke class (${rider.level})`, type: "class", system: { identifier: rider.level, levels: 5 } });
    await actor.createEmbeddedDocuments("Item", items, { renderSheet: false });

    const activity = actor.items.getName(source.name).system.activities.contents[0];
    const formula = async () => ((await activity.rollDamage({}, { configure: false }, { create: false })) || []).map(roll => roll.formula).join(" ; ");
    const part = TFRAvatarRiderPart(rider, actor);
    if (!part) return result(failed("the rider has no amount for the test character"));
    const before = await formula();
    if (before.includes(part)) return result(failed(`"${part}" was added without the avatar: ${before}`));

    const item = actor.items.find(candidate => candidate.getFlag(TFR_MODULE_ID, "relicId") === relic.id);
    const avatar = item.effects.find(effect => effect.getFlag(TFR_MODULE_ID, "slot") === "avatar");
    if (!avatar) return result(failed("the relic item has no avatar effect to apply"));
    const data = avatar.toObject();
    delete data._id;
    Object.assign(data, { disabled: false, transfer: false, origin: item.uuid });
    await actor.createEmbeddedDocuments("ActiveEffect", [data]);
    const after = await formula();
    return result(after.includes(part) ? passed(`formula: ${before} → ${after}`) : failed(`with the avatar active the formula was "${after}", expected it to include ${part}`));
  } catch (error) {
    return result(failed(`threw: ${error?.message || error}`));
  }
}

/**
 * The Universal Relic Bonus on feature save DCs (31-feature-save-dc.js). A feature with the same DC
 * written twice, once as a formula and once as an ability, must show the same number with and
 * without a relic: dnd5e adds the bonus to the ability one, the module to the formula one.
 */
async function TFRRunFeatureSaveDcSmoke(relic, index, folder) {
  const result = outcome => [{ relic: "(all relics)", passive: "Feature save DCs", ...outcome }];
  try {
    const actor = await Actor.create({
      name: "TFR Smoke — feature save DC",
      type: "character",
      folder: folder.id,
      system: { abilities: { wis: { value: 10 + 2 * SMOKE_MOD } } },
      flags: { [TFR_MODULE_ID]: { smokeTest: true } }
    }, { renderSheet: false });
    const save = (id, dc) => ({ _id: id, type: "save", name: id, save: { ability: ["con"], dc } });
    await actor.createEmbeddedDocuments("Item", [{
      name: "Smoke feature", type: "feat",
      system: { activities: {
        smokeformula0000: save("smokeformula0000", { calculation: "", formula: "8 + @prof + @abilities.wis.mod" }),
        smokeability0000: save("smokeability0000", { calculation: "wis", formula: "" })
      } }
    }], { renderSheet: false });
    const read = () => { const acts = actor.items.getName("Smoke feature").system.activities; return [acts.get("smokeformula0000").save.dc.value, acts.get("smokeability0000").save.dc.value]; };
    const [baseFormula, baseAbility] = read();
    if (baseFormula !== baseAbility) return result(failed(`without a relic the two DCs differ: formula ${baseFormula}, ability ${baseAbility}`));
    const relicData = TFRBuildItem(relic, "exalted", index, false);
    relicData.system.equipped = true;
    relicData.system.attuned = true;
    await actor.createEmbeddedDocuments("Item", [relicData], { renderSheet: false });
    const [formula, ability] = read();
    const expected = baseFormula + SMOKE_BONUS;
    return result(formula === expected && ability === expected
      ? passed(`DC ${baseFormula} → ${formula} for both a formula and an ability DC`)
      : failed(`with a +${SMOKE_BONUS} relic expected DC ${expected} for both; formula ${formula}, ability ${ability}`));
  } catch (error) {
    return result(failed(`threw: ${error?.message || error}`));
  }
}

function TFRSmokeReportHtml(result) {
  const colour = { passed: "#2e7d32", failed: "#c62828", skipped: "#6d6d6d", manual: "#8d6e00" };
  const line = entry => `<tr><td>${TFREscapeHtml(entry.relic)}</td><td>${TFREscapeHtml(entry.passive)}</td><td style="color:${colour[entry.status]};font-weight:bold">${entry.status}</td><td>${TFREscapeHtml(entry.detail || "")}</td></tr>`;
  const order = { failed: 0, manual: 1, skipped: 2, passed: 3 };
  const rows = [...result.rows].sort((a, b) => order[a.status] - order[b.status]);
  const s = result.summary;
  return `<p><strong>${s.passed}</strong> passed, <strong>${s.failed}</strong> failed, <strong>${s.manual}</strong> manual, <strong>${s.skipped}</strong> skipped.
    Foundry ${TFREscapeHtml(result.versions.foundry)}, dnd5e ${TFREscapeHtml(result.versions.system)}, The First Relics ${TFREscapeHtml(result.versions.module)}.</p>
    <div style="max-height:420px;overflow:auto"><table><thead><tr><th>Relic</th><th>Passive</th><th>Result</th><th>Detail</th></tr></thead><tbody>${rows.map(line).join("")}</tbody></table></div>`;
}

/**
 * Runs the live smoke test. Options: `only` (array of relic ids), `confirm` (ask first, default
 * true), `report` (show the result dialog, default true).
 * Returns { ok, summary: { passed, failed, skipped, manual }, versions, rows, cleanup }.
 */
export async function TFRRunSmokeTest({ only = null, confirm = true, report = true } = {}) {
  if (!game.user?.isGM) { TFRNotifyWarn(TFRT("The First Relics: GM only.")); return null; }
  if (game.combats.some(combat => combat.started && !combat.getFlag(TFR_MODULE_ID, "smokeTest"))) {
    TFRNotifyWarn(TFRT("The First Relics: finish the running combat before starting the smoke test."));
    return null;
  }
  if (confirm) {
    const go = await foundry.applications.api.DialogV2.confirm({
      window: { title: TFRT("Compatibility Smoke Test") },
      content: `<p>${TFRT("This builds temporary characters in their own folder, starts short test combats, and deletes everything again when it is done. Campaign characters are not touched. It takes about a minute; run it when no session is in progress.")}</p>`,
      rejectClose: false
    });
    if (!go) return null;
  }

  const stateBefore = JSON.stringify(game.settings.get(TFR_MODULE_ID, "relicState"));
  const timeBefore = game.time.worldTime;
  const messagesBefore = new Set(game.messages.map(message => message.id));
  const rows = [];
  const cleanup = { ok: true, notes: [] };
  ui.notifications?.info?.(TFRT("The First Relics: smoke test running…"));

  try {
    await TFRDeleteSmokeLeftovers();
    const contract = TFRCheckDnd5eContract();
    rows.push({
      relic: "(all relics)",
      passive: "System fields and Active Effects",
      status: contract.ok ? "passed" : "failed",
      detail: contract.ok
        ? `dnd5e ${contract.system}: fields present, every relic effect change applies`
        : [...contract.missing.map(entry => `missing ${entry.path}`), ...contract.ineffective.map(change => `no effect: ${change.key} (${change.source})`)].join("; ")
    });
    for (const label of TFRUnmappedSmokePassives()) rows.push({ relic: label, passive: "(unmapped)", status: "failed", detail: "This hook-driven passive has no smoke scenario." });

    const folder = await Folder.create({ name: SMOKE_FOLDER, type: "Actor" });
    const relics = await TFRLoadRelics();
    if (relics.length && !only) rows.push(...await TFRRunFeatureSaveDcSmoke(relics[0], 1, folder));
    for (const [index, relic] of relics.entries()) {
      if (only && !only.includes(relic.id)) continue;
      const scenarios = TFR_SMOKE_SCENARIOS[relic.id];
      if (scenarios) rows.push(...await TFRRunRelicSmoke(relic, index + 1, scenarios, folder));
      rows.push(...await TFRRunAvatarRiderSmoke(relic, index + 1, folder));
    }
  } catch (error) {
    rows.push({ relic: "(run)", passive: "(run)", status: "failed", detail: `The smoke test stopped: ${error?.message || error}` });
  } finally {
    await new Promise(resolve => setTimeout(resolve, 500)); // let other modules finish posting about the test combats
    try { await TFRDeleteSmokeLeftovers(messagesBefore); } catch (error) { cleanup.ok = false; cleanup.notes.push(`Could not delete every test document: ${error?.message || error}`); }
    if (JSON.stringify(game.settings.get(TFR_MODULE_ID, "relicState")) !== stateBefore) {
      await game.settings.set(TFR_MODULE_ID, "relicState", JSON.parse(stateBefore));
      cleanup.notes.push("Relic progress was changed by the test and has been restored.");
    }
    if (game.time.worldTime !== timeBefore) {
      const moved = game.time.worldTime - timeBefore;
      await game.time.advance(-moved);
      cleanup.notes.push(`World time moved by ${moved} seconds during the test and has been set back.`);
      if (game.time.worldTime !== timeBefore) cleanup.ok = false;
    }
    if (game.actors.some(actor => actor.getFlag(TFR_MODULE_ID, "smokeTest"))) { cleanup.ok = false; cleanup.notes.push("Some test characters are still in the world."); }
  }

  const summary = { passed: 0, failed: 0, skipped: 0, manual: 0 };
  for (const entry of rows) summary[entry.status] += 1;
  const result = {
    ok: !summary.failed && cleanup.ok,
    summary,
    versions: { foundry: game.version, system: game.system.version, module: TFR_VERSION, midi: game.modules.get("midi-qol")?.active ? game.modules.get("midi-qol").version : "", dae: game.modules.get("dae")?.active ? game.modules.get("dae").version : "" },
    rows,
    cleanup
  };
  console.log(`The First Relics | Smoke test: ${summary.passed} passed, ${summary.failed} failed, ${summary.manual} manual, ${summary.skipped} skipped.`);
  console.table(rows);
  if (cleanup.notes.length) console.warn("The First Relics | Smoke test cleanup:", cleanup.notes);
  if (report) {
    foundry.applications.api.DialogV2.prompt({
      window: { title: TFRT("Compatibility Smoke Test") },
      position: { width: 760 },
      content: TFRSmokeReportHtml(result) + (cleanup.notes.length ? `<p><strong>Cleanup:</strong> ${cleanup.notes.map(TFREscapeHtml).join(" ")}</p>` : ""),
      rejectClose: false
    }).catch(() => {});
  }
  return result;
}

Hooks.once("ready", () => {
  if (globalThis.FirstRelics) globalThis.FirstRelics.runSmokeTest = TFRRunSmokeTest;
});
