/**
 * Gauntlet of the First Maker (Artificer): the game definitions the module code reads.
 * Lore, feature text, stages and affinity events are in data/relics.json.
 */
export default {
  id: "gauntlet_first_maker",
  /** Damage type of the relic's damage abilities. */
  damageType: "force",
  /** The six abilities by slot: what the item's activities are built from. */
  abilities: {
    active1: { name: "Instant Prototype", type: "utility", activation: "bonus", charges: 1, range: 5, target: "creature" },
    active2: { name: "Overclock", type: "utility", activation: "reaction", charges: 2, range: 60, target: "creature" },
    active3: { name: "Reforge", type: "utility", activation: "bonus", charges: 3, range: 0, target: "self" },
    active4: { name: "Arcane Vise", type: "save", activation: "action", charges: 4, range: 60, target: "creature", save: "str", damage: { number: 8, denomination: 6, type: "force" } },
    avatar: { name: "Avatar of the First Maker", type: "utility", activation: "bonus", charges: 8, range: 0, target: "self" },
    signature: { name: "The Final Design", type: "utility", activation: "bonus", charges: 0, range: 0, target: "self" }
  },
  /** Per-slot overrides on top of `abilities` that describe how each activity is automated. */
  automation: {
    active1: { role: "feature-free-use", note: "Tinker's Magic without a use, plus temporary hit points; GM-resolved." },
    active2: { role: "feature-free-use", note: "Flash of Genius without a use; GM-resolved." },
    active3: { role: "item-recharge", note: "A replicated magic item regains two charges; GM-resolved." },
    active4: { role: "save-control", note: "STR save; 8d6 force (half on a success) and Restrained on a failure." },
    avatar: { role: "self-buff", effect: true, note: "Flight, hover and force resistance; the force damage is added once on each of your turns to an attack or Artificer spell damage roll. Ally temporary hit points are GM-resolved." },
    signature: { role: "self-state", note: "Free Overclock once per round; GM-resolved." }
  },
  /** Extra damage while the avatar is active, added to the bearer's damage rolls (see TFRAddAvatarRider). */
  avatarRider: { on: "attack-or-class-spell", classSpell: "artificer", limit: "own-turn", level: "artificer", type: "force" },
  /** Always-on passives as Active Effects: passive index -> { changes, aura?, note? }. */
  passiveEffects: {},
  /** Passives run by hooks in 27-passive-triggers.js: passive index -> { note? }. */
  passiveTriggers: { 1: {}, 3: { note: "artificerSpells" } },
  /** Active Effect changes applied when an ability is used, by slot. `bonus` is the stage bonus. */
  abilityEffects: ({ bonus, add, upgrade, override, custom }) => ({
    avatar: [
      { key: "system.attributes.movement.fly", mode: upgrade, value: "30", priority: 20 },
      { key: "system.attributes.movement.hover", mode: custom, value: "true", priority: 20 },
      { key: "system.traits.dr.value", mode: add, value: "force", priority: 20 }
    ]
  }),
  /** What the module does when an ability is used, by slot (helper effects, conditions, reminders). `mode` gives an Active Effect mode by name. */
  runtime: ({ mode }) => ({
    active1: { note: "Instant Prototype is manual: use Tinker's Magic without expending a use, then you or a willing creature within 5 feet gains temporary hit points equal to your proficiency bonus + the relic bonus." },
    active2: { note: "Overclock is manual: use Flash of Genius without expending a use. A roll can benefit from Overclock or Flash of Genius only once." },
    active3: { note: "Reforge is manual: a magic item you created with Replicate Magic Item regains two expended charges, up to its maximum." },
    active4: { condition: "restrained", targetName: "Restrained — Arcane Vise", rounds: 1, seconds: 6 },
    avatar: { selfEffect: true },
    signature: { note: "The Final Design is manual: for 1 minute, once per round you can use Overclock without spending charges or your Reaction." }
  })
};
