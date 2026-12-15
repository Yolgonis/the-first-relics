/**
 * Bandolier of the First Slayer (Monster Hunter, Grim Hollow): the game definitions the module code reads.
 * Lore, feature text, stages and affinity events are in data/relics.json.
 */
export default {
  id: "bandolier_first_slayer",
  /** Damage type of the relic's damage abilities. */
  damageType: "psychic",
  /** Ability for the relic save DC (8 + proficiency + modifier + relic bonus); the class has no spellcasting. */
  saveDcAbility: "int",
  /** The six abilities by slot: what the item's activities are built from. */
  abilities: {
    active1: { name: "Mark the Weakness", type: "damage", activation: "bonus", charges: 1, range: 60, target: "creature", damage: { number: 3, denomination: 8, type: "psychic" } },
    active2: { name: "Second Response", type: "utility", activation: "special", charges: 2, range: 0, target: "self" },
    active3: { name: "Brace Against the Dark", type: "utility", activation: "reaction", charges: 3, range: 0, target: "self" },
    active4: { name: "Killing Ground", type: "save", activation: "bonus", charges: 4, range: 30, target: "creature", save: "wis" },
    avatar: { name: "Avatar of the First Slayer", type: "utility", activation: "bonus", charges: 8, range: 0, target: "self" },
    signature: { name: "Name the Beast", type: "utility", activation: "bonus", charges: 0, range: 120, target: "creature" }
  },
  /** Per-slot overrides on top of `abilities` that describe how each activity is automated. */
  automation: {
    active1: { role: "bonus-damage", note: "Extra psychic damage on the marked hit against a studied creature; advantage and ignoring resistance are GM-resolved." },
    active2: { role: "extra-reaction", note: "One additional Studied Response; GM-resolved." },
    active3: { role: "saving-reroll", note: "Rolls the Intelligence save; Advantage against a studied creature is chosen on the roll." },
    active4: { role: "save-control", note: "WIS save; Frightened and no Reactions on a failure." },
    avatar: { role: "self-buff", effect: true, note: "Flight, hover and psychic resistance; the 1d8 psychic is added once on each of your turns to a weapon damage roll. The additional Studied Response is GM-resolved." },
    signature: { role: "target-state", note: "Named creature; GM-resolved." }
  },
  /** Extra damage while the avatar is active, added to the bearer's damage rolls (see TFRAddAvatarRider). */
  avatarRider: { on: "weapon", limit: "own-turn", dice: "1d8", type: "psychic" },
  /** Always-on passives as Active Effects: passive index -> { changes, aura?, note? }. */
  passiveEffects: {
    0: { changes: [["system.attributes.init.bonus", "ADD", "+{bonus}"]], note: "initiativeOnly" }
  },
  /** Passives run by hooks in 27-passive-triggers.js: passive index -> { note? }. */
  passiveTriggers: {},
  /** Active Effect changes applied when an ability is used, by slot. `bonus` is the stage bonus. */
  abilityEffects: ({ bonus, add, upgrade, override, custom }) => ({
    avatar: [
      { key: "system.attributes.movement.fly", mode: upgrade, value: "30", priority: 20 },
      { key: "system.attributes.movement.hover", mode: custom, value: "true", priority: 20 },
      { key: "system.traits.dr.value", mode: add, value: "psychic", priority: 20 }
    ]
  }),
  /** What the module does when an ability is used, by slot (helper effects, conditions, reminders). `mode` gives an Active Effect mode by name. */
  runtime: ({ mode }) => ({
    active1: { note: "Mark the Weakness: your next weapon attack against the target before the end of your next turn has Advantage. Against a studied creature it also ignores Resistance, and the rolled psychic damage applies only if that attack hits." },
    active2: { note: "Second Response is manual: make one additional Studied Response before the start of your next turn without spending your Reaction. Only one relic-granted Studied Response per round; it cannot trigger Slayer's Aid." },
    active3: { rerollSave: { abilities: ["int"] }, note: "Roll with Advantage if a studied creature caused the save." },
    active4: { condition: "frightened", targetName: "Frightened — Killing Ground", rounds: 1, seconds: 6, note: "A creature that fails also cannot take Reactions until the end of your next turn, even if it is immune to Frightened." },
    avatar: { selfEffect: true, note: "Every hostile creature counts as studied, and once per round you can make one additional Studied Response." },
    signature: { note: "Name the Beast is manual: for 1 minute the named creature is studied, cannot regain hit points, and your weapon attacks against it have Advantage and ignore Resistance. Once per round, reduce damage it deals to you or an ally within 60 feet by your Monster Hunter level." }
  })
};
