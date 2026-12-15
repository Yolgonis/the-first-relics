# What The First Relics Automates

This page is generated from the module's own definitions (`node tools/automation-matrix.mjs`), so it matches the installed version.

Every relic's universal bonus (AC, saving throws, spell save DC, attack rolls and weapon damage), its charges, its item art and the unlocking of abilities by form are always automated. The tables below cover what differs from relic to relic.

- **Always on**: an Active Effect on the bearer while the relic is equipped and attuned.
- **On the event**: applied by the module when the event happens (rolling damage, taking damage, starting combat, casting, resting).
- **GM**: the module shows the text; the GM applies it.

## Cloak of Fey Paths (Ranger)

| Passive | How | Notes |
|---|---|---|
| Unbroken Mark | On the event | Automated. |
| Shroud of Leaves | On the event | Automated. |
| Marked Quarry | On the event | Automated when you roll the Hunter's Mark damage activity. |
| Eternal Hunt | GM | Resolved by the GM. |

| Cost | Ability | The module | Notes |
|---|---|---|---|
| 1 charge | Fey Step | Spends charges, moves the token | Spends the charge and teleports the token with the module's placement picker. |
| 2 charges | Arrow of the First Hunt | Rolls damage, 4d8, applies its effect | Extra force damage after a weapon hit; moving Hunter's Mark is manual. |
| 3 charges | Glamour Veil | Spends charges | Disadvantage on the triggering attack and the counterattack are GM-resolved. |
| 4 charges | Briar Snare | Asks for a save, STR save, applies restrained | STR save after a weapon hit; Restrained until the end of your next turn. |
| Avatar (8 charges) | Avatar of The Hunt | Spends charges, applies its effect | Flight, hover and a second Hunter's Mark die are automated; the second mark and the companion are GM-resolved. |
| Signature | Signature of The Hunt | Once per long rest, applies its effect | Maximized Hunter's Mark damage is automated; the extra attack, tracking and free Fey Step are GM-resolved. |

## Mantle of the First Seer (Wizard)

| Passive | How | Notes |
|---|---|---|
| Unshaken Mind | Always on | Automated. |
| Living Chronicle | On the event | Temporary hit points are automated; surprise is GM-resolved. |
| Prepared Mind | On the event | Automated. |
| Arcane Edge | On the event | Automated. |

| Cost | Ability | The module | Notes |
|---|---|---|---|
| 1 charge | Veil of Possibility | Spends charges, applies its effect | +5 AC until the start of your next turn. |
| 2 charges | Moment of Clarity | Spends charges | Add/subtract relic bonus before outcome. |
| 3 charges | Threads of Fate | Spends charges | Reroll effect; no damage. |
| 4 charges | Rewrite the Page | Spends charges | Regains an expended spell slot of a level up to the relic bonus. |
| Avatar (8 charges) | Avatar of Understanding | Spends charges, applies its effect | Flight, hover, truesight and check/save bonuses; the free spell is GM-resolved. |
| Signature | Signature of Understanding | Once per long rest | Chronicle Unwritten is reroll only; no damage. |

## Girdle of the Unbroken (Barbarian)

| Passive | How | Notes |
|---|---|---|
| Primal Hide | On the event | Automated while a Rage effect is active. |
| Undying Fury | On the event | Automated. |
| Will Before Wound | On the event | Automated while a Rage effect is active. |
| Thunderous Fury | Always on | Automated. |

| Cost | Ability | The module | Notes |
|---|---|---|---|
| 1 charge | Primal Surge | Spends charges | Enter Rage without a bonus action (spend a Rage use) and move half your speed; GM-resolved. |
| 2 charges | Stoneheart Surge | Rolls damage, 4d8 | Extra force damage after a melee hit. |
| 3 charges | Refuse the Fall | Spends charges, rolls the save again | Asks which save failed and rolls it again. |
| 4 charges | Earthshaker Leap | Asks for a save, STR save, applies prone | STR save; Prone, and a flying target falls. The leap is moved manually. |
| Avatar (8 charges) | Avatar of Indomitable Will | Spends charges, applies its effect, adds its damage to damage rolls | Flight, hover and prone immunity; the once-per-turn force damage is added to melee weapon damage rolls. |
| Signature | Signature of Indomitable Will | Once per long rest, applies its effect | 1 HP refusal state. |

## Chains of the Patron (Warlock)

| Passive | How | Notes |
|---|---|---|
| Borrowed Power | On the event | Automated for warlock spells and Eldritch Blast; pact weapons are GM-resolved. |
| Pact Reservoir | On the event | Automated. |
| Binding Ward | On the event | Automated. |
| Forbidden Lore | Always on | Automated. |

| Cost | Ability | The module | Notes |
|---|---|---|---|
| 1 charge | Unbroken Pact | Spends charges | Keep concentration on a warlock spell; GM-resolved. |
| 2 charges | Borrowed Ruin | Rolls damage, 4d8 | Extra necrotic damage. |
| 3 charges | Chain of Binding | Asks for a save, STR save, applies restrained | STR save; apply Restrained if Midi does not. |
| 4 charges | Pay the Difference | Spends charges, rolls the save again | Asks which save failed and rolls it again; the necrotic cost is applied by hand. |
| Avatar (8 charges) | Avatar of Ambition | Spends charges, applies its effect, adds its damage to damage rolls | Flight, hover and necrotic resistance; the once-per-turn necrotic damage is added to warlock spell and Eldritch Blast damage rolls (pact weapons are GM-resolved). |
| Signature | Signature of Ambition | Asks for a save, CHA save, applies restrained | CHA save against Price of Eternity. |

## Aegis of the Dawn (Fighter)

| Passive | How | Notes |
|---|---|---|
| Second Dawn | On the event | Automated. |
| Guardian's Burden | GM | Resolved by the GM. |
| Dawnblade | Always on | Automated. |
| First Light | On the event | Automated. |

| Cost | Ability | The module | Notes |
|---|---|---|---|
| 1 charge | Tactical Renewal | Spends charges | Regains a Superiority Die or Psionic Energy die, or a use of Second Wind. |
| 2 charges | Dawn Barrier | Spends charges, applies its effect |  |
| 3 charges | Surge of Dawn | Spends charges | Regains one expended use of Action Surge. |
| 4 charges | Sunbreak Strike | Rolls damage, 4d8 | Extra radiant damage after a weapon hit; blinding a fiend or undead is GM-resolved. |
| Avatar (8 charges) | Dawn Incarnate | Spends charges, applies its effect, adds its damage to damage rolls | Flight, hover and resistances; the once-per-turn radiant damage is added to weapon damage rolls. The second Weapon Mastery property is GM-resolved. |
| Signature | Last Sunrise | Once per long rest | Last Sunrise healing/refusal is GM-resolved; fear/charm cleanup helper ran on the selected target if any. |

## Crown of the Conqueror (Paladin)

| Passive | How | Notes |
|---|---|---|
| Crowned Smite | On the event | Automated when you roll Divine Smite damage. |
| Banner of Order | On the event | When combat starts, the GM chooses the allies. |
| King's Mercy | On the event | Automated. |
| Commander's Resolve | GM | Resolved by the GM. |

| Cost | Ability | The module | Notes |
|---|---|---|---|
| 1 charge | Crown's Judgment | Rolls damage, 3d8 | Extra radiant damage after a melee hit. |
| 2 charges | Royal Decree | Asks for a save, WIS save, applies charmed | WIS save; compelled until the end of your next turn. |
| 3 charges | Divine Mandate | Spends charges | Regains one expended use of Channel Divinity. |
| 4 charges | March of Kings | Spends charges | Allies move or attack with their reactions; GM-resolved. |
| Avatar (8 charges) | King Eternal | Spends charges, applies its effect | Flight, hover, psychic resistance and radiant melee damage; the larger aura is GM-resolved. |
| Signature | The World Shall Kneel | Asks for a save, WIS save, applies frightened |  |

## Bands of the Inner Dragon (Monk)

| Passive | How | Notes |
|---|---|---|
| Dragon's Grip | GM | Resolved by the GM. |
| Breath Between Blows | GM | Resolved by the GM. |
| Dragon Hide | On the event | Automated. |
| Dragon's Fang | Always on | Automated for all melee weapon attacks. |

| Cost | Ability | The module | Notes |
|---|---|---|---|
| 1 charge | Dragon Seizes | Rolls damage, 2@scale.monk.die | Force damage (2 Martial Arts dice) to a creature that hits or misses you with a melee attack. |
| 2 charges | Still Breath | Spends charges | Regains relic bonus + 1 Focus Points. |
| 3 charges | Coiled Scales | Spends charges, applies its effect | +5 AC until the start of your next turn. |
| 4 charges | Perfect Strike | Rolls damage, 4@scale.monk.die | Extra force damage (4 Martial Arts dice) after a hit. |
| Avatar (8 charges) | Inner Dragon Manifest | Spends charges, applies its effect | Flight, hover, extra force damage; 1 Focus Point at the start of each of your turns. |
| Signature | Dragon Unbound | Once per long rest, applies its effect | Regains all Focus Points; resistances, immunities, 19-20 critical range. |

## Cloak of the Umbral Veil (Rogue)

| Passive | How | Notes |
|---|---|---|
| Deepened Shadows | On the event | Automated when you roll Sneak Attack damage. |
| Umbral Shroud | On the event | Automated when damage is applied from a chat card. |
| Cunning Shadow | GM | Resolved by the GM. |
| Unseen Hunter | On the event | Automated with Midi-QOL and DAE. |

| Cost | Ability | The module | Notes |
|---|---|---|---|
| 1 charge | Shadow Step | Spends charges, moves the token |  |
| 2 charges | Second Shadow | Spends charges | Reaction weapon attack; Sneak Attack applies if unused this turn. |
| 3 charges | Fade Away | Spends charges | Invisible until the end of your next turn. |
| 4 charges | Death From Silence | Rolls damage, 8d6 | Extra necrotic damage after a Sneak Attack hit; the stun save is GM-resolved. |
| Avatar (8 charges) | Walker Between Shadows | Spends charges, applies its effect | While Walker Between Shadows lasts, you can apply Sneak Attack twice per turn (to different creatures) and take the Hide action as a bonus action in any light. |
| Signature | One Step Behind | Rolls damage, 10d6, moves the token | One Step Behind damage is rolled by the activity; teleport helper can be used for shadow movement. |

## Heart of Yggdrasil (Druid)

| Passive | How | Notes |
|---|---|---|
| Nature's Blessing | On the event | Automated when healing is applied from a chat card. |
| Endless Seasons | On the event | Automated. |
| Endless Spring | On the event | Automated for allies with tokens on the current scene. |
| Primal Wrath | On the event | Automated for druid spell damage; Wild Shape attacks are GM-resolved. |

| Cost | Ability | The module | Notes |
|---|---|---|---|
| 1 charge | Rooted Focus | Spends charges | Turn the failed concentration save into a success; GM-resolved. |
| 2 charges | Nature's Embrace | Rolls healing, 4d8 |  |
| 3 charges | Bark of Yggdrasil | Spends charges, applies its effect | +2 AC and resistance to bludgeoning, piercing and slashing for 1 minute. |
| 4 charges | Roots of Eternity | Asks for a save, STR save, applies restrained |  |
| Avatar (8 charges) | Avatar of Yggdrasil | Spends charges, applies its effect | Flight, hover, resistances and extra poison damage; free Wild Shape uses are GM-resolved. |
| Signature | World Reborn | Once per long rest | World Reborn healing/damage is GM-resolved; cleanup helper ran on selected target if any. |

## Vestments of the First Saint (Cleric)

| Passive | How | Notes |
|---|---|---|
| Gentle Light | Aura (needs Aura Effects) | Automated as an aura with the Aura Effects module. |
| Saint's Grace | On the event | Automated. |
| Font of Divinity | On the event | Automated. |
| Radiant Sermon | On the event | Automated. |

| Cost | Ability | The module | Notes |
|---|---|---|---|
| 1 charge | Blessing | Spends charges, applies its effect |  |
| 2 charges | Cleansing Light | Spends charges | Cleansing Light helper removed common conditions from the selected target. |
| 3 charges | Steadfast Prayer | Spends charges | Turn the failed concentration save into a success; GM-resolved. |
| 4 charges | Wings of Mercy | Rolls healing, 6d8 |  |
| Avatar (8 charges) | Saint Incarnate | Spends charges, applies its effect | Flight, hover and radiant resistance; ally healing each turn is GM-resolved. |
| Signature | Miracle of the First Saint | Once per long rest | Miracle cleanup helper ran on selected target; resurrection/healing remains GM-resolved. |

## Blood of the First Dragon (Sorcerer)

| Passive | How | Notes |
|---|---|---|
| Wellspring | On the event | Automated. |
| Draconic Blood | Always on | Automated. |
| Twin Heart | GM | Resolved by the GM. |
| Elemental Wrath | On the event | Automated. |

| Cost | Ability | The module | Notes |
|---|---|---|---|
| 1 charge | Kindled Sorcery | Spends charges | Regains one expended use of Innate Sorcery. |
| 2 charges | Burning Blood | Spends charges, applies its effect | Extra 2d6 fire damage on weapon and spell attacks. |
| 3 charges | Blood Tithe | Spends charges | Regains relic bonus + 2 Sorcery Points. |
| 4 charges | Primordial Breath | Rolls damage, 10d6 |  |
| Avatar (8 charges) | First Dragon Incarnate | Spends charges, applies its effect, adds its damage to damage rolls | Flight, hover and resistances; the once-per-turn 2d10 is added to damage rolls as fire (change the type on the roll for cold or lightning). The Metamagic discount is GM-resolved. |
| Signature | Heart of the First Flame | Once per long rest, applies its effect | Regains all Sorcery Points; resistance to all damage and a 19-20 critical range; advantage and exhaustion are GM-resolved. |

## Lyre of the First Song (Bard)

| Passive | How | Notes |
|---|---|---|
| Endless Refrain | On the event | Automated. |
| Resounding Chord | Always on | Automated. |
| Symphony Eternal | GM | Resolved by the GM. |
| Dissonant Edge | On the event | Automated. |

| Cost | Ability | The module | Notes |
|---|---|---|---|
| 1 charge | Rallying Chord | Rolls healing, 2d8 |  |
| 2 charges | Ballad of Heroes | Spends charges, applies its effect |  |
| 3 charges | Encore | Spends charges | Regains two expended uses of Bardic Inspiration. |
| 4 charges | Chorus of Creation | Spends charges, applies its effect |  |
| Avatar (8 charges) | First Song Incarnate | Spends charges, applies its effect | Flight, hover and resistances; free and after-success Bardic Inspiration are GM-resolved. |
| Signature | The First Song | Asks for a save, WIS save, applies its effect, applies charmed |  |

## Gauntlet of the First Maker (Artificer)

| Passive | How | Notes |
|---|---|---|
| Maker's Insight | GM | Resolved by the GM. |
| Restless Workshop | On the event | Automated. |
| Living Blueprint | GM | Resolved by the GM. |
| Arcane Calibration | On the event | Automated for Artificer spells; replicated magic items and the Spell-Storing Item are GM-resolved. |

| Cost | Ability | The module | Notes |
|---|---|---|---|
| 1 charge | Instant Prototype | Spends charges | Tinker's Magic without a use, plus temporary hit points; GM-resolved. |
| 2 charges | Overclock | Spends charges | Flash of Genius without a use; GM-resolved. |
| 3 charges | Reforge | Spends charges | A replicated magic item regains two charges; GM-resolved. |
| 4 charges | Arcane Vise | Asks for a save, STR save, 8d6, applies restrained | STR save; 8d6 force (half on a success) and Restrained on a failure. |
| Avatar (8 charges) | Avatar of the First Maker | Spends charges, applies its effect, adds its damage to damage rolls | Flight, hover and force resistance; the force damage is added once on each of your turns to an attack or Artificer spell damage roll. Ally temporary hit points are GM-resolved. |
| Signature | The Final Design | Once per long rest | Free Overclock once per round; GM-resolved. |

## Bandolier of the First Slayer (Monster Hunter)

| Passive | How | Notes |
|---|---|---|
| Annotated Prey | Always on | Initiative is automated; the knowledge checks are GM-resolved. |
| Opening Read | GM | Resolved by the GM. |
| Punishing Study | GM | Resolved by the GM. |
| Expose the Breach | GM | Resolved by the GM. |

| Cost | Ability | The module | Notes |
|---|---|---|---|
| 1 charge | Mark the Weakness | Rolls damage, 3d8 | Extra psychic damage on the marked hit against a studied creature; advantage and ignoring resistance are GM-resolved. |
| 2 charges | Second Response | Spends charges | One additional Studied Response; GM-resolved. |
| 3 charges | Brace Against the Dark | Spends charges, rolls the save again | Rolls the Intelligence save; Advantage against a studied creature is chosen on the roll. |
| 4 charges | Killing Ground | Asks for a save, WIS save, applies frightened | WIS save; Frightened and no Reactions on a failure. |
| Avatar (8 charges) | Avatar of the First Slayer | Spends charges, applies its effect, adds its damage to damage rolls | Flight, hover and psychic resistance; the 1d8 psychic is added once on each of your turns to a weapon damage roll. The additional Studied Response is GM-resolved. |
| Signature | Name the Beast | Once per long rest | Named creature; GM-resolved. |
