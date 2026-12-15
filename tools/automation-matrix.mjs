/**
 * Writes docs/AUTOMATION.md: for every relic, what the module automates and what stays with the GM.
 *
 *   node tools/automation-matrix.mjs           write the file
 *   node tools/automation-matrix.mjs --check   fail if the file is out of date
 *
 * The table is built from data/relics.json and the relic definitions in src/relics/, so it cannot
 * drift from the code; a test runs the --check comparison.
 */
import fs from "node:fs";
import { relics } from "../tests/foundry-stub.mjs";
import { TFRPassiveAutomationNote } from "../src/04-items.js";
import { TFR_RELIC_DEFINITIONS } from "../src/relics/index.js";

const file = new URL("../docs/AUTOMATION.md", import.meta.url);
const plain = html => String(html).replace(/<[^>]+>/g, "");
const name = html => String(html).match(/<strong>(.*?)\.?<\/strong>/)?.[1] || "";
const cell = text => String(text).replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();
const SLOT_LABEL = { active1: "1 charge", active2: "2 charges", active3: "3 charges", active4: "4 charges", avatar: "Avatar (8 charges)", signature: "Signature" };
const KIND = { damage: "Rolls damage", heal: "Rolls healing", save: "Asks for a save", utility: "Spends charges" };

function passiveRow(relic, definition, index) {
  const effect = definition.passiveEffects?.[index];
  const trigger = definition.passiveTriggers?.[index];
  const how = effect ? (effect.aura ? "Aura (needs Aura Effects)" : "Always on") : trigger ? "On the event" : "GM";
  const note = effect || trigger ? TFRPassiveAutomationNote(effect || trigger) : "Resolved by the GM.";
  return `| ${cell(name(relic.features.passives[index]))} | ${how} | ${cell(note)} |`;
}

function abilityRow(relic, definition, slot) {
  const ability = definition.abilities[slot];
  const runtime = definition.runtime({ mode: mode => mode })[slot] || {};
  const does = [slot === "signature" && ability.type === "utility" ? "Once per long rest" : KIND[ability.type]];
  if (ability.save) does.push(`${ability.save.toUpperCase()} save`);
  const dice = ability.damage || ability.healing;
  if (dice) does.push(dice.formula || `${dice.number}d${dice.denomination}`);
  if (runtime.selfEffect || definition.abilityEffects({ bonus: 3 })[slot]?.length) does.push("applies its effect");
  if (runtime.condition) does.push(`applies ${runtime.condition}`);
  if (runtime.rerollSave) does.push("rolls the save again");
  if (runtime.teleport) does.push("moves the token");
  if (slot === "avatar" && definition.avatarRider) does.push("adds its damage to damage rolls");
  const note = definition.automation?.[slot]?.note || runtime.note || "";
  return `| ${SLOT_LABEL[slot]} | ${cell(ability.name)} | ${cell(does.filter(Boolean).join(", "))} | ${cell(note)} |`;
}

export function renderAutomationMatrix() {
  const lines = [
    "# What The First Relics Automates",
    "",
    "This page is generated from the module's own definitions (`node tools/automation-matrix.mjs`), so it matches the installed version.",
    "",
    "Every relic's universal bonus (AC, saving throws, spell save DC, attack rolls and weapon damage), its charges, its item art and the unlocking of abilities by form are always automated. The tables below cover what differs from relic to relic.",
    "",
    "- **Always on**: an Active Effect on the bearer while the relic is equipped and attuned.",
    "- **On the event**: applied by the module when the event happens (rolling damage, taking damage, starting combat, casting, resting).",
    "- **GM**: the module shows the text; the GM applies it.",
    ""
  ];
  for (const relic of relics) {
    const definition = TFR_RELIC_DEFINITIONS[relic.id];
    lines.push(`## ${relic.name} (${relic.class})`, "", "| Passive | How | Notes |", "|---|---|---|");
    for (let index = 0; index < relic.features.passives.length; index++) lines.push(passiveRow(relic, definition, index));
    lines.push("", "| Cost | Ability | The module | Notes |", "|---|---|---|---|");
    for (const slot of Object.keys(SLOT_LABEL)) lines.push(abilityRow(relic, definition, slot));
    lines.push("");
  }
  return `${lines.join("\n").trimEnd()}\n`;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop())) {
  const text = renderAutomationMatrix();
  if (process.argv.includes("--check")) {
    const current = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
    if (current !== text) { console.error("docs/AUTOMATION.md is out of date; run node tools/automation-matrix.mjs"); process.exit(1); }
    console.log("docs/AUTOMATION.md is up to date.");
  } else {
    fs.writeFileSync(file, text, "utf8");
    console.log(`Wrote docs/AUTOMATION.md (${text.split("\n").length} lines).`);
  }
}
