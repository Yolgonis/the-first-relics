# 1. Balance review

Both relics have strong identities. **The Maker needs less Flash of Genius stacking, and the Slayer needs tighter control over additional attacks and critical hits.** I would keep both at the existing set's power level.

I'm treating the universal relic bonus as a fixed design constraint. At Final Form, the additional +5 to attacks, saves, AC and spell DC already pushes bounded accuracy considerably. Neither relic needs further unconditional accuracy improvements.

For the Artificer, I'm using the published 2024-compatible version from *Eberron: Forge of the Artificer*. One important distinction is that level 14 already restores one Flash of Genius per Short Rest, and level 20 restores all uses while attuned to a magic item. Soul of Artifice also specifically requires Uncommon or Rare replicas. [Official Artificer overview](https://www.dndbeyond.com/posts/2106-whats-new-with-the-artificer-in-eberron-forge-of)

## A. Gauntlet of the First Maker

| Slot | Verdict | Reason |
|---|---|---|
| P1 — Maker's Insight | **Too strong late** | With Intelligence +5 and relic +5, Flash grants +10 after a known failure. On yourself, that's effectively +15 including the universal save bonus. |
| P2 — Restless Workshop | **Weak early, excessive later** | Completely dormant before level 7. Later, initiative recovery combines with Short Rest recovery and Overclock to practically remove resource pressure. |
| P3 — Living Blueprint | **Strong** | An additional permanent magic item can benefit another party member and provide another 20 HP through Soul of Artifice. Potentially stronger than Prepared Mind. |
| P4 — Arcane Calibration | **Good with clarification** | Matches Arcane Edge. However, items distributed among allies could trigger it on multiple turns each round. |
| 1 — Instant Prototype | **Too weak** | Mundane equipment rarely competes with Shield, free Rage activation or a 30-foot teleport. |
| 2 — Overclock | **Good** | Appropriate resource conversion, although dependent on level 7 and heavily amplified by P1. |
| 3 — Reforge | **Too strong late** | Five restored charges for three relic charges can generate exceptional value with powerful replicated items. |
| 4 — Stored Brilliance | **Balanced** | Identical to the Wizard's equivalent, but less distinctive. |
| Avatar | **Strong** | Essentially the Barbarian's damage Avatar plus a party-wide saving throw aura. Particularly powerful alongside a Paladin. |
| Signature | **Overpowered** | Once per **turn** without a reaction means potentially rescuing every party member during the same round, with a +10 bonus under the original P1. |

**Attunement ruling:** The Gauntlet should occupy one normal attunement slot. Living Blueprint should increase replication capacity without increasing attunement capacity or overriding rarity limits.

## B. Bandolier of the First Slayer

| Slot | Verdict | Reason |
|---|---|---|
| P1 — Annotated Prey | **Slightly weak** | Highly situational compared with the Wizard's unconditional surprise protection. Grimoire checks may already have Expertise. |
| P2 — Opening Read | **Good, dangerous at 20** | Excellent flexibility, but potentially extends Grave Strike's instant defeat mechanic to virtually any boss. |
| P3 — Punishing Study | **Strong but acceptable** | Adds damage and protects an ally simultaneously. Expert Strike already makes the triggering hit unusually reliable. |
| P4 — Slayer's Precision | **Obsolete at 20** | Grave Strike already grants 18–20. The passive completely disappears against its intended targets. |
| 1 — Mark the Weakness | **Good** | Advantage is useful, although Expert Strike and the universal bonus make accuracy less valuable at higher levels. |
| 2 — Second Response | **Too strong late** | Repeated reaction recovery enables additional attacks, each potentially triggering Slayer's Aid and Grave Strike. |
| 3 — Brace Against the Dark | **Good** | Comparable to Refuse the Fall. Knowledgeable Defense changes the original save, but this still provides a valuable reroll. |
| 4 — Killing Ground | **Slightly weak** | Four charges for one round of control against a restricted creature type, with widespread Frightened immunity. |
| Avatar | **Too strong late** | Universal specialization plus extra Studied Responses potentially unlocks Grave Strike against everything while multiplying Slayer's Aid. |
| Signature | **Weak at 20** | Its principal offensive benefit is already provided by Grave Strike. Against an enemy without regeneration or resistance, it may accomplish nothing. |

The biggest concern is the combination of reaction attacks and the capstone. Under normal [2024 reaction rules](https://www.dndbeyond.com/sources/dnd/br-2024/playing-the-game), a spent reaction returns at the start of your next turn.

Assuming Intelligence +5, a normal weapon ability modifier of +5 and proficiency +6, a level 20 Hunter already has **+21 to weapon attacks** with the universal bonus, before any weapon enchantment.

Against a qualifying creature, the probability of at least one critical hit becomes:

| Attacks | Normal rolls | With advantage |
|---|---:|---:|
| 2 | 27.8% | 47.8% |
| 3 | 38.6% | 62.3% |
| 4 | 47.8% | 72.8% |

Every additional attack significantly increases access to Grave Strike. Avoid further expanding its critical range or adding large damage dice that also inflate its Constitution save DC.

---

# 2. Class fit and replacements

## Artificer

The strongest design direction is **building, distributing and improving inventions**. The original draft leans too heavily on Flash of Genius while largely overlooking Spell-Storing Item.

| Feature | Recommended change |
|---|---|
| Maker's Insight | Keep tool bonuses. Increase Flash of Genius range to 60 feet instead of increasing its numerical bonus. |
| Restless Workshop | Recover one Tinker's Magic use on initiative, or one Flash of Genius if none remain. |
| Living Blueprint | Allow one additional Common or Uncommon replica from a known plan. Exclude that additional item from Drain Magic Item and Soul of Artifice. |
| Arcane Calibration | Restrict to once on your turn. Explicitly include replicated weapons and Spell-Storing Item. |
| Instant Prototype | Also grant temporary HP equal to proficiency bonus + relic bonus to yourself or a nearby ally. Flavor it as a protective gadget. |
| Overclock | Keep. Provide a smaller fallback before level 7. |
| Reforge | Restore a fixed two charges, respecting the item's maximum. |
| Stored Brilliance | Allow the choice between spell slot restoration and restoring a Spell-Storing Item use. |
| Avatar | Replace the generic save aura with a benefit triggered by allies using your inventions. |
| Signature | One free, reactionless Flash per round. Ordinary Flash remains available at its normal cost. |

## Monster Hunter

Its defining resource is **the reaction economy backed by specialized knowledge**. It doesn't need an invented point pool.

I recommend introducing one shared term for the relic:

**Studied creature:** A creature belonging to your Monster Grimoire types, or temporarily designated by this relic. Temporary designations enable the relic's benefits, Knowledgeable Defense and Lair Sense, but do not independently qualify a creature for Grave Strike.

| Feature | Recommended change |
|---|---|
| Annotated Prey | Keep the knowledge bonus and add the relic bonus to Initiative. |
| Opening Read | Keep with the temporary designation rule above. |
| Punishing Study | Keep. Its protective effect fits Vigilance especially well. |
| Slayer's Precision | Replace with **Expose the Breach**. Once on your turn, hitting a studied creature empowers the next allied hit against it for +2d8 damage. |
| Mark the Weakness | Keep advantage. Restrict resistance bypass to studied creatures. |
| Second Response | Grant one additional Studied Response against a different triggering attack. It cannot trigger Slayer's Aid. |
| Brace Against the Dark | Keep. Grant advantage on the reroll against studied creatures. |
| Killing Ground | Affect all chosen studied creatures. Make reaction denial independent of Frightened immunity. |
| Avatar | Keep universal study and one additional Response, sharing a limit with Second Response. |
| Signature | Replace redundant critical expansion with sustained advantage, resistance penetration and protection against the named enemy's damage. |

**Important shared limit:** The Hunter can make at most one additional Studied Response granted by the relic per round, regardless of source. Additional Responses never trigger Slayer's Aid and cannot be chained.

---

# 3. Foundry VTT automation

These ratings describe the **recommended versions**, using native dnd5e capabilities where practical.

- **A** — Native Active Effect or activity.
- **B** — Requires an event hook, conditional roll modification or resource automation.
- **C** — Requires GM adjudication for a meaningful part of the effect.

Foundry's dnd5e system supports passive and temporary effects, conditional rules, activity consumption and effect durations. Cross-actor item tracking and reaction sequencing are the main implementation challenges here. [Active Effects](https://github.com/foundryvtt/dnd5e/wiki/Active-Effects) · [Activities](https://github.com/foundryvtt/dnd5e/wiki/Activities) · [Conditional rules](https://github.com/foundryvtt/dnd5e/wiki/Active-Effect-Rules)

| Slot | Artificer | Rating | Monster Hunter | Rating |
|---|---|:---:|---|:---:|
| P1 | Maker's Insight | B | Annotated Prey | B/C |
| P2 | Restless Workshop | B | Opening Read | B |
| P3 | Living Blueprint | B | Punishing Study | B |
| P4 | Arcane Calibration | B | Expose the Breach | B |
| 1 | Instant Prototype | B | Mark the Weakness | B |
| 2 | Overclock | B | Second Response | B |
| 3 | Reforge | B | Brace Against the Dark | B |
| 4 | Stored Brilliance | B | Killing Ground | A/B |
| Avatar | First Maker | B | First Slayer | B |
| Signature | The Final Design | B | Name the Beast | B |

**Implementation priorities**

- **Artificer:** Track the creator of each replica and Spell-Storing Item, including after transfer to another actor. Flag the Living Blueprint item separately.
- **Monster Hunter:** Maintain a set of actual Grimoire types, temporary studied targets and a per-round additional Response counter.
- **Killing Ground:** The save, template and Frightened effect are native. Automatic eligibility filtering and reaction prevention require additional handling.
- **Annotated Prey:** Initiative is native. Determining whether an arbitrary knowledge check concerns a particular monster may require GM input.

Neither relic needs a predominantly GM-adjudicated combat feature.

---

# 4. Names and theme

| | Original | Recommendation |
|---|---|---|
| Artificer form | Gauntlet | **Keep** |
| Relic | Gauntlet of the First Maker | **Keep** |
| Virtue | Invention | **Ingenuity** |
| True name | Kaelvorn, The Hand That Made the First Tool | **Kaelvorn, The Hand That Shaped Tomorrow** |
| Monster Hunter form | Bandolier | **Keep** |
| Relic | Bandolier of the First Slayer | **Keep** |
| Virtue | Vigilance | **Keep** |
| True name | Vesk'ra, The Eye That Named the Dark | **Keep** |

Ingenuity feels more like a personal virtue than Invention. Kaelvorn's revised epithet also better captures iteration and legacy.

The Bandolier is particularly distinctive among your existing equipment. I would depict it as weathered leather bearing engraved silver specimen plates, each recording a forgotten monster's weakness.

Vesk'ra's existing true name is excellent. It expresses the idea that understanding something terrible is the first step toward overcoming it.

---

# 5. Recommended final versions

Both relics retain your universal bonuses, Affinity progression, charge progression and standard unlock schedule. I recommend a Bonus Action to activate either Avatar or Signature.

## GAUNTLET OF THE FIRST MAKER

*Artificer · Virtue: Ingenuity*  
*Craft, Ingenuity, Iteration, Legacy*  
**True name — Kaelvorn, The Hand That Shaped Tomorrow**

### Passives

1. **Maker's Insight** *(Dormant)* — Add your relic bonus to ability checks using tools. The range of your Flash of Genius increases to 60 feet.
2. **Restless Workshop** *(Dormant)* — When you roll Initiative, regain one expended use of Tinker's Magic. If you have Flash of Genius and have no uses remaining, you may regain one use of it instead.
3. **Living Blueprint** *(Awakened)* — You can maintain one additional Common or Uncommon item from a known Replicate Magic Item plan. Normal attunement and rarity limits apply. This additional item cannot fuel Drain Magic Item or Soul of Artifice and must remain Common or Uncommon.
4. **Arcane Calibration** *(Exalted)* — Once on each of your turns, when you deal damage or restore HP with an Artificer spell, one of your replicated items or your Spell-Storing Item, add your Intelligence modifier + relic bonus to one target's damage or healing.

### Actives

- **Instant Prototype** *(Bonus Action, 1)* — Use Tinker's Magic without expending a use. You or one willing creature within 5 feet gains temporary HP equal to your proficiency bonus + relic bonus.
- **Overclock** *(Reaction, 2)* — Use Flash of Genius without expending a use. Before gaining that feature, you may instead add your relic bonus to a failed ability check or saving throw made by yourself or a creature you can see within 30 feet.
- **Reforge** *(Bonus Action, 3)* — Touch a magic item you created with Replicate Magic Item. It regains two expended charges, up to its maximum. This cannot restore Spell-Storing Item uses or relic charges.
- **Stored Brilliance** *(Bonus Action, 4)* — Regain one expended spell slot of a level no higher than your relic bonus or the highest spell level available to you through Artificer progression, whichever is lower. Alternatively, touch your still-active Spell-Storing Item to restore one expended use, up to its normal maximum.

### Avatar of the First Maker

*Bonus Action · 8 charges · 1 minute*

An intricate arcane frame assembles around you from interlocking plates of luminous metal.

- Gain a Fly Speed of 30 feet with Hover.
- Once on each of your turns, when you hit with an attack or deal damage with an Artificer spell, deal additional Force damage equal to your Artificer level to one target.
- **Masterwork Network.** Once per round, when an ally within 60 feet hits with a weapon you replicated or activates one of your replicated magic items or your Spell-Storing Item, that ally gains temporary HP equal to your Intelligence modifier + relic bonus.

### Signature — The Final Design

*Bonus Action · Once per Long Rest · 1 minute*

You perceive every failure as an unfinished design.

Once per round, you can use Flash of Genius without expending a use or your Reaction. You can still use Flash of Genius normally, but a creature can benefit from it only once per roll.

---

## BANDOLIER OF THE FIRST SLAYER

*Monster Hunter · Virtue: Vigilance*  
*Study, Preparation, Dread, Resolve*  
**True name — Vesk'ra, The Eye That Named the Dark**

**Studied creatures.** Creatures of your Monster Grimoire types are studied creatures. Temporary study granted by this relic also qualifies a creature for Knowledgeable Defense and Lair Sense, but does not extend Grave Strike eligibility.

**Relic save DC** = 8 + proficiency bonus + Intelligence modifier + relic bonus.

**Additional Responses.** You can make only one additional Studied Response granted by this relic per round. It must respond to a separate attack, cannot trigger Slayer's Aid and cannot generate another additional Response.

### Passives

1. **Annotated Prey** *(Dormant)* — Add your relic bonus to Initiative rolls and Intelligence or Wisdom checks concerning your Monster Grimoire creature types.
2. **Opening Read** *(Dormant)* — Once per Long Rest, when you roll Initiative, choose one creature you can see. It becomes a studied creature for you until combat ends.
3. **Punishing Study** *(Awakened)* — When your Studied Response attack hits, it deals extra damage equal to your relic bonus, and the creature has Disadvantage on the triggering attack.
4. **Expose the Breach** *(Exalted)* — Once on each of your turns, when you hit a studied creature with a weapon attack, you expose its weakness until the start of your next turn. The next weapon attack by an ally that hits it deals an additional 2d8 damage of the weapon's type.

### Actives

- **Mark the Weakness** *(Bonus Action, 1)* — Choose a creature you can see within 60 feet. Your next weapon attack against it before the end of your next turn has Advantage. If it is a studied creature, that attack also ignores Resistance to its damage.
- **Second Response** *(No Action, 2)* — After hitting with your normal Studied Response, gain one additional Studied Response before the start of your next turn. It requires no Reaction and is expended whether it hits or misses.
- **Brace Against the Dark** *(Reaction, 3)* — When you fail a saving throw, reroll it as an Intelligence saving throw. If a studied creature caused the save, make the reroll with Advantage. You must use the new result.
- **Killing Ground** *(Bonus Action, 4)* — Each studied creature of your choice within 30 feet must make a Wisdom save against your relic save DC. On a failure, it becomes Frightened of you and cannot take Reactions until the end of your next turn. Immunity to Frightened does not prevent the loss of Reactions on a failed save.

### Avatar of the First Slayer

*Bonus Action · 8 charges · 1 minute*

The bandolier's silver plates unfold into spectral pages, revealing the anatomy and weaknesses of every enemy around you.

- Gain a Fly Speed of 30 feet with Hover.
- Every hostile creature counts as a studied creature for you.
- Once per round, you can make one additional Studied Response without spending your Reaction. This shares the additional Response limit with Second Response.

### Signature — Name the Beast

*Bonus Action · Once per Long Rest · 1 minute*

Name one creature you can see within 120 feet. Its every movement, instinct and vulnerability becomes an open page in your Grimoire.

- The named creature becomes a studied creature.
- Your weapon attacks against it have Advantage and ignore Resistance to their damage.
- It cannot regain HP.
- Once per round, when it deals damage to you or an ally you can see within 60 feet, you can reduce the damage taken by one such creature by your Monster Hunter level, requiring no action.

The effect ends early if the named creature dies.

---

**Final assessment:** The Maker becomes the set's distributed support and resource-management specialist. The Slayer becomes its dedicated counterattacker and single-enemy protector. Both remain powerful at level 20 without replacing their class capstones or encroaching on the Ranger's hunting identity.

The most important playtest targets are Living Blueprint's additional item economy and the Hunter's extra Studied Response at levels 17–20. Those are the two mechanics whose practical value will vary most with party composition.