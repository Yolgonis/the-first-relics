# Part 1 — Mechanics

## 1. Pattern audit

Your reading is broadly correct. There are a few important distinctions between recurring design patterns and universal rules.

| Pattern | Actual prevalence | Design conclusion |
|---|---|---|
| Initiative resource recovery | 9/12, including two variable-quantity recoveries | Strong convention |
| Class-specific offensive passive | Nearly universal, with different scaling models | Preserve class identity |
| Defensive passive | Very common | Include on both |
| Fixed-dice damage or healing active | 10/12, excluding the Monk's unresolved dice | Include on both |
| Save-based active | 5/12 | Useful convention |
| Avatar flight with Hover | 12/12, including the Barbarian's limited flight | Universal |
| Avatar damage resistance | Common, with exceptions | Include on both |
| Avatar offensive rider | Common, with several exceptions | Include on both |
| Signature as sustained state or burst | 12/12 | Preserve |
| Designated damage type | 12/12 | Universal |

The Artificer has a suitable initiative resource in Tinker's Magic. The Monster Hunter benefits more naturally from an initiative-based study feature. I would retain that distinction instead of introducing a new expendable class resource. The class interactions are consistent with the published [Artificer overview](https://www.dndbeyond.com/posts/2106-whats-new-with-the-artificer-in-eberron-forge-of) and [Monster Hunter overview](https://www.dndbeyond.com/posts/2060-lets-build-a-monster-hunter-with-ben-byrne-from).

## 2. Shared progression

Both relics inherit the existing universal bonuses without modification.

| Stage | Affinity | Bonus | Charges | Unlocks |
|---|---:|---:|---:|---|
| Dormant | 0–299 | +1 | 3 | P1, P2, A1, A2 |
| Awakened | 300–749 | +2 | 6 | P3, A3, A4 |
| Exalted | 750–999 | +3 | 10 | P4, Avatar |
| Final Form | 1000 | +5 | 15 | Signature, subject to hidden requirements |

**Relic save DC for both:** 8 + proficiency bonus + Intelligence modifier + relic bonus. Apply the relic bonus only once.

Automation tags below describe the recommended implementation. `[AE]` indicates a persistent Active Effect, `[hook]` indicates event-driven automation, and `[GM]` indicates that at least one material part requires manual adjudication. These are implementation recommendations, since the module source was not supplied.

## 3. Gauntlet of the First Maker

**Artificer · Ingenuity · Damage type `force`**

The main changes are defensive temporary HP on initiative, a Force damage and control active replacing Stored Brilliance, and Force resistance during Avatar. Living Blueprint and the replicated-item interactions remain intact.

### Passives

| # | Stage | Feature | Handling |
|---|---|---|---|
| P1 | Dormant | Maker's Insight — Tool checks and extended Flash of Genius range | [GM] |
| P2 | Dormant | Restless Workshop — Resource recovery and temporary HP on Initiative | [hook] |
| P3 | Awakened | Living Blueprint — One additional restricted replicated item | [GM] |
| P4 | Exalted | Arcane Calibration — Intelligence modifier + relic bonus to damage or healing | [GM] |

### Ability metadata

| Ability | Type | Activation | Charges | Range | Target | Save | Dice | Handling |
|---|---|---|---:|---:|---|---|---|---|
| Instant Prototype | utility | bonus | 1 | 5 | creature | — | — | [GM] |
| Overclock | utility | reaction | 2 | 60 | creature | — | — | [GM] |
| Reforge | utility | bonus | 3 | 0 | self | — | — | [GM] |
| Arcane Vise | save | action | 4 | 60 | creature | str | 8d6 force | [hook] |
| Avatar of the First Maker | utility | bonus | 8 | 0 | self | — | — | [GM] |
| The Final Design | utility | bonus | 0 | 0 | self | — | — | [GM] |

Reforge uses `self` because the supplied target vocabulary lacks an item target. The bearer selects the eligible item manually.

Arcane Vise combines the missing rolled damage and saving throw mechanics. The Avatar's additional Force damage remains equal to Artificer level, with no separate damage dice.

## 4. Bandolier of the First Slayer

**Monster Hunter · Vigilance · Damage type `psychic`**

Psychic damage represents the supernatural exploitation of instinct, fear and anatomical knowledge. Mark the Weakness gains a conditional damage roll. The Avatar gains Psychic resistance and a modest offensive rider, accounting for the considerable power already provided by an additional Studied Response.

### Passives

| # | Stage | Feature | Handling |
|---|---|---|---|
| P1 | Dormant | Annotated Prey — Initiative and creature knowledge | [GM] |
| P2 | Dormant | Opening Read — Temporary study on Initiative | [GM] |
| P3 | Awakened | Punishing Study — Studied Response damage and defensive Disadvantage | [GM] |
| P4 | Exalted | Expose the Breach — Allied weapon damage against exposed prey | [GM] |

### Ability metadata

| Ability | Type | Activation | Charges | Range | Target | Save | Dice | Handling |
|---|---|---|---:|---:|---|---|---|---|
| Mark the Weakness | damage | bonus | 1 | 60 | creature | — | 3d8 psychic | [GM] |
| Second Response | utility | special | 2 | 0 | self | — | — | [GM] |
| Brace Against the Dark | utility | reaction | 3 | 0 | self | — | — | [GM] |
| Killing Ground | save | bonus | 4 | 30 | creature | wis | — | [GM] |
| Avatar of the First Slayer | utility | bonus | 8 | 0 | self | — | 1d8 psychic | [GM] |
| Name the Beast | utility | bonus | 0 | 120 | creature | — | — | [GM] |

The Bandolier requires more GM handling because its eligibility checks depend on third-party class features. Individual components such as Initiative, flight, resistance and damage rolls can still be automated independently.

**Implementation safeguards**

- Mark the Weakness rolls its damage on the qualifying hit. Activating the ability does not immediately damage the target.
- Avatar damage dice are recurring riders and must not roll upon activation.
- Flash of Genius and Overclock cannot benefit the same roll more than once.
- Temporary study never grants Grave Strike eligibility.
- Second Response and Avatar share one additional Studied Response per round. That Response requires a separate triggering attack, cannot trigger Slayer's Aid and cannot generate another additional Response.

The complete player-facing mechanics appear in the `features` fields below, avoiding duplicate versions of the rules text.

---

# Part 2 — Narrative data

## Gauntlet of the First Maker

```json
{
  "id": "gauntlet_first_maker",
  "name": "Gauntlet of the First Maker",
  "trueName": {
    "name": "Kaelvorn",
    "title": "The Hand That Shaped Tomorrow",
    "full": "Kaelvorn, The Hand That Shaped Tomorrow",
    "unlockAffinity": 1000,
    "revealed": false
  },
  "class": "Artificer",
  "virtue": "Ingenuity",
  "theme": "Craft • Ingenuity • Iteration • Legacy",
  "personality": {
    "temperament": [
      "Curious",
      "Exacting",
      "Patient",
      "Inventive",
      "Quietly proud"
    ],
    "likes": [
      "Repairing what others discard",
      "Learning from failure",
      "Teaching a willing apprentice",
      "Finding unexpected solutions",
      "Creating things that outlive their maker"
    ],
    "dislikes": [
      "Wasteful destruction",
      "Claiming another's work",
      "Careless craftsmanship",
      "Hiding dangerous flaws",
      "Knowledge withheld out of pride"
    ],
    "corePhrase": "Try again.",
    "roleplayGuidance": "Kaelvorn speaks like an old master beside a crowded workbench. It asks questions, notices small imperfections, and takes particular delight in solutions it did not anticipate. It measures a maker by what survives them."
  },
  "moodMap": [
    {
      "min": 0,
      "max": 99,
      "mood": "Silent",
      "description": "The gauntlet feels cold and slightly too large."
    },
    {
      "min": 100,
      "max": 299,
      "mood": "Curious",
      "description": "The fingers twitch near unfamiliar mechanisms."
    },
    {
      "min": 300,
      "max": 499,
      "mood": "Instructive",
      "description": "The relic whispers questions whenever a design fails."
    },
    {
      "min": 500,
      "max": 749,
      "mood": "Collaborative",
      "description": "The relic begins finishing the bearer's sketches."
    },
    {
      "min": 750,
      "max": 999,
      "mood": "Inspired",
      "description": "Maker and bearer imagine the same impossible things."
    },
    {
      "min": 1000,
      "max": 1000,
      "mood": "Masterwork",
      "description": "Kaelvorn places the future in the bearer's hands."
    }
  ],
  "affinityEvents": [
    {
      "id": "repair_discarded",
      "label": "Restored something others believed beyond repair",
      "delta": 15,
      "category": "Craft"
    },
    {
      "id": "invent_solution",
      "label": "Solved a dangerous problem through an unexpected invention",
      "delta": 25,
      "category": "Ingenuity"
    },
    {
      "id": "learn_from_failure",
      "label": "Improved a design after a meaningful failure",
      "delta": 20,
      "category": "Iteration"
    },
    {
      "id": "equip_companion",
      "label": "Created something that saved a companion in danger",
      "delta": 20,
      "category": "Protection"
    },
    {
      "id": "teach_apprentice",
      "label": "Taught another person a valuable craft or discovery",
      "delta": 20,
      "category": "Legacy"
    },
    {
      "id": "sacrifice_masterwork",
      "label": "Sacrificed a prized creation to save others",
      "delta": 35,
      "category": "Sacrifice"
    },
    {
      "id": "lasting_creation",
      "label": "Created something that will serve generations to come",
      "delta": 50,
      "category": "Milestone"
    },
    {
      "id": "steal_design",
      "label": "Claimed another maker's work as your own",
      "delta": -25,
      "category": "Violation"
    },
    {
      "id": "conceal_flaw",
      "label": "Concealed a dangerous flaw to protect your reputation",
      "delta": -35,
      "category": "Violation"
    },
    {
      "id": "destroy_craft",
      "label": "Destroyed valuable craftsmanship out of spite",
      "delta": -25,
      "category": "Violation"
    },
    {
      "id": "hoard_knowledge",
      "label": "Withheld knowledge that could have prevented suffering",
      "delta": -30,
      "category": "Violation"
    }
  ],
  "hiddenRequirements": [
    {
      "id": "reach_1000",
      "label": "Reach 1000 Affinity",
      "requiredFor": "signature",
      "completed": false,
      "secret": true
    },
    {
      "id": "perfect_failure",
      "label": "Turn a genuine failure into a greater creation",
      "requiredFor": "signature",
      "completed": false,
      "secret": true
    },
    {
      "id": "give_masterwork",
      "label": "Give away a creation you intended to keep forever",
      "requiredFor": "signature",
      "completed": false,
      "secret": true
    },
    {
      "id": "teach_successor",
      "label": "Teach someone enough to surpass you in a craft",
      "requiredFor": "signature",
      "completed": false,
      "secret": true
    },
    {
      "id": "build_for_tomorrow",
      "label": "Build something for people you will never meet",
      "requiredFor": "signature",
      "completed": false,
      "secret": true
    }
  ],
  "features": {
    "passives": [
      "<strong>Maker's Insight.</strong> You add the relic bonus to ability checks you make using tools. The range of your Flash of Genius increases to 60 feet.",
      "<strong>Restless Workshop.</strong> When you roll Initiative, you gain temporary hit points equal to your proficiency bonus + the relic bonus and regain one expended use of Tinker's Magic. If you have Flash of Genius and have no uses remaining, you can regain one use of it instead.",
      "<strong>Living Blueprint.</strong> You can maintain one additional Common or Uncommon magic item from a Replicate Magic Item plan you know. Normal attunement limits apply. This item must remain Common or Uncommon and cannot be used for Drain Magic Item or Soul of Artifice.",
      "<strong>Arcane Calibration.</strong> Once on each of your turns, when you deal damage or restore hit points with an Artificer spell, a magic item you replicated, or your Spell-Storing Item, add your Intelligence modifier + the relic bonus to the damage or healing of one target."
    ],
    "actives": [
      "<strong>Instant Prototype.</strong> Bonus Action, 1 charge. Use Tinker's Magic without expending a use. You or one willing creature within 5 feet of you gains temporary hit points equal to your proficiency bonus + the relic bonus.",
      "<strong>Overclock.</strong> Reaction, 2 charges. Use Flash of Genius without expending a use. If you lack that feature, you can instead add the relic bonus to a failed ability check or saving throw made by you or a creature you can see within 30 feet. A roll can benefit from Overclock or Flash of Genius only once.",
      "<strong>Reforge.</strong> Bonus Action, 3 charges. Touch a magic item you created with Replicate Magic Item. It regains two expended charges, up to its maximum. This feature cannot restore relic charges or uses of Spell-Storing Item.",
      "<strong>Arcane Vise.</strong> Action, 4 charges. Spectral jaws close around one creature you can see within 60 feet. It must make a Strength saving throw against your relic save DC. On a failure, it takes 8d6 Force damage and is Restrained until the end of your next turn. On a success, it takes half as much damage only."
    ],
    "avatar": "<strong>Avatar of the First Maker.</strong> Bonus Action, 8 charges, 1 minute. Plates of luminous metal assemble around you. You gain a flying speed of 30 feet with Hover and resistance to Force damage. Once on each of your turns, when you hit with an attack or deal damage with an Artificer spell, one target takes extra Force damage equal to your Artificer level. Once per round, when an ally within 60 feet hits with a weapon you replicated or activates one of your replicated magic items or your Spell-Storing Item, that ally gains temporary hit points equal to your Intelligence modifier + the relic bonus.",
    "signature": "<strong>The Final Design.</strong> Bonus Action, once per Long Rest, 1 minute. Every failure appears to you as an unfinished design. Once per round, you can use Overclock without spending charges or your Reaction. You can still use Flash of Genius normally, but a roll can benefit from Overclock or Flash of Genius only once."
  },
  "dreams": [
    {
      "id": "empty_workbench",
      "stage": "dormant",
      "affinityMin": 100,
      "title": "The Empty Workbench",
      "text": "A single broken gear rests beneath a lamp. Someone has left you the tools."
    },
    {
      "id": "thousand_failures",
      "stage": "awakened",
      "affinityMin": 300,
      "title": "A Thousand Failures",
      "text": "A thousand shattered inventions cover the floor. The last one begins to move."
    },
    {
      "id": "city_of_hands",
      "stage": "exalted",
      "affinityMin": 750,
      "title": "The City of Hands",
      "text": "A city rises from a single drawing. Thousands of hands finish what yours began."
    },
    {
      "id": "kaelvorn",
      "stage": "signature",
      "affinityMin": 1000,
      "title": "Kaelvorn",
      "text": "An old maker closes his toolbox and asks what you will build tomorrow."
    }
  ],
  "memories": [
    {
      "id": "first_tool",
      "title": "The First Tool",
      "locked": true,
      "text": "A stone was shaped to fit a mortal hand."
    },
    {
      "id": "broken_wheel",
      "title": "The Broken Wheel",
      "locked": true,
      "text": "A child discovered what the master had overlooked."
    },
    {
      "id": "bridge_of_winter",
      "title": "The Winter Bridge",
      "locked": true,
      "text": "A hundred families crossed before the river thawed."
    },
    {
      "id": "empty_stool",
      "title": "The Empty Stool",
      "locked": true,
      "text": "An apprentice never returned to finish her work."
    },
    {
      "id": "last_blueprint",
      "title": "The Last Blueprint",
      "locked": true,
      "text": "A dying hand left the final page blank."
    }
  ],
  "quotes": {
    "positive": [
      "Try again.",
      "Better.",
      "I had not thought of that.",
      "That will outlive us."
    ],
    "negative": [
      "You knew it would fail.",
      "Whose hands made that?",
      "Such a waste.",
      "Pride makes poor joints."
    ],
    "neutral": [
      "Measure twice.",
      "What is missing?",
      "Listen to the metal.",
      "Every break leaves a lesson."
    ],
    "signature": [
      "The last page is yours.",
      "Let tomorrow inherit our work.",
      "Show me what comes next."
    ]
  },
  "signatureCeremony": {
    "title": "Kaelvorn Awakens",
    "text": [
      "You enter a workshop filled with everything you have ever made.",
      "An old maker waits beside an unfinished drawing.",
      "He offers you his tools and takes the apprentice's seat.",
      "For the first time, he watches you work in silence.",
      "The name burns into your palm: Kaelvorn, The Hand That Shaped Tomorrow."
    ]
  },
  "lore": {
    "origin": "Kaelvorn is the memory of the first mortal who made a tool for hands that had yet to be born.",
    "hiddenSorrow": "Kaelvorn spent a lifetime perfecting a creation his apprentice never lived to see. Her unfinished work still lies beside his own.",
    "knownRumor": "Old smiths say the gauntlet taps its fingers whenever someone nearby is about to make a useful mistake.",
    "appearanceDormant": "A single iron gauntlet with brass finger joints, worn brown leather, and a small copper gear set into the back of the hand.",
    "appearanceAwakened": "Fine blue light traces engraved measurements across the knuckles. Three exposed brass gears turn beneath a clear crystal plate.",
    "appearanceExalted": "Overlapping silver plates extend to the elbow. Golden rings orbit the wrist, projecting translucent blue diagrams between the fingers.",
    "appearanceSignature": "White-gold plates float above a hand of living blue light. A miniature celestial mechanism turns within the palm, surrounded by slowly unfolding golden blueprints."
  }
}
```

---

## Bandolier of the First Slayer

```json
{
  "id": "bandolier_first_slayer",
  "name": "Bandolier of the First Slayer",
  "trueName": {
    "name": "Vesk'ra",
    "title": "The Eye That Named the Dark",
    "full": "Vesk'ra, The Eye That Named the Dark",
    "unlockAffinity": 1000,
    "revealed": false
  },
  "class": "Monster Hunter",
  "virtue": "Vigilance",
  "theme": "Study • Preparation • Dread • Resolve",
  "personality": {
    "temperament": [
      "Watchful",
      "Methodical",
      "Suspicious",
      "Unflinching",
      "Secretly compassionate"
    ],
    "likes": [
      "Studying unfamiliar creatures",
      "Preparing before danger arrives",
      "Keeping watch while others sleep",
      "Warning those who cannot defend themselves",
      "Questioning the nature of a monster"
    ],
    "dislikes": [
      "Reckless pursuit",
      "Ignoring clear warnings",
      "Hunting for amusement",
      "Mistaking appearance for guilt",
      "Leaving others to face a known threat"
    ],
    "corePhrase": "Look again.",
    "roleplayGuidance": "Vesk'ra speaks in a low voice, often drawing attention to something the bearer missed. It distrusts easy conclusions and remembers the cost of a careless hunt. It grows unexpectedly gentle when the frightened are safe."
  },
  "moodMap": [
    {
      "min": 0,
      "max": 99,
      "mood": "Silent",
      "description": "The bandolier hangs stiffly against the chest."
    },
    {
      "min": 100,
      "max": 299,
      "mood": "Observant",
      "description": "The silver clasps turn toward unfamiliar sounds."
    },
    {
      "min": 300,
      "max": 499,
      "mood": "Questioning",
      "description": "The relic whispers doubts about the bearer's conclusions."
    },
    {
      "min": 500,
      "max": 749,
      "mood": "Trusting",
      "description": "The relic shares signs it once kept to itself."
    },
    {
      "min": 750,
      "max": 999,
      "mood": "Vigilant",
      "description": "Bearer and relic keep watch together."
    },
    {
      "min": 1000,
      "max": 1000,
      "mood": "All-Seeing",
      "description": "Vesk'ra finally trusts another to take the watch."
    }
  ],
  "affinityEvents": [
    {
      "id": "study_unknown",
      "label": "Discovered a meaningful truth about an unfamiliar creature",
      "delta": 15,
      "category": "Study"
    },
    {
      "id": "prepare_hunt",
      "label": "Prepared for a dangerous encounter using knowledge gained through study",
      "delta": 20,
      "category": "Preparation"
    },
    {
      "id": "warn_innocent",
      "label": "Warned innocent people of a threat before it reached them",
      "delta": 20,
      "category": "Protection"
    },
    {
      "id": "uncover_truth",
      "label": "Uncovered the true nature of a misunderstood creature",
      "delta": 25,
      "category": "Discernment"
    },
    {
      "id": "stand_watch",
      "label": "Kept watch at personal cost so others could rest safely",
      "delta": 20,
      "category": "Vigilance"
    },
    {
      "id": "face_old_dread",
      "label": "Faced a creature that had previously driven you to despair",
      "delta": 35,
      "category": "Resolve"
    },
    {
      "id": "end_generational_hunt",
      "label": "Ended a threat that had haunted a community for generations",
      "delta": 50,
      "category": "Milestone"
    },
    {
      "id": "hunt_for_pleasure",
      "label": "Hunted a harmless creature for amusement or vanity",
      "delta": -25,
      "category": "Violation"
    },
    {
      "id": "ignore_warning",
      "label": "Ignored a credible warning and endangered others",
      "delta": -30,
      "category": "Violation"
    },
    {
      "id": "condemn_innocent",
      "label": "Condemned an innocent creature because of its appearance",
      "delta": -35,
      "category": "Violation"
    },
    {
      "id": "abandon_watch",
      "label": "Abandoned a promised watch for personal convenience",
      "delta": -25,
      "category": "Violation"
    }
  ],
  "hiddenRequirements": [
    {
      "id": "reach_1000",
      "label": "Reach 1000 Affinity",
      "requiredFor": "signature",
      "completed": false,
      "secret": true
    },
    {
      "id": "name_unknown",
      "label": "Discover the truth behind a creature no living scholar understands",
      "requiredFor": "signature",
      "completed": false,
      "secret": true
    },
    {
      "id": "spare_the_innocent",
      "label": "Spare a creature you were certain deserved death",
      "requiredFor": "signature",
      "completed": false,
      "secret": true
    },
    {
      "id": "watch_until_dawn",
      "label": "Keep others safe through a night you believe you will not survive",
      "requiredFor": "signature",
      "completed": false,
      "secret": true
    },
    {
      "id": "end_the_hunt",
      "label": "Abandon a long-awaited hunt to protect those in immediate danger",
      "requiredFor": "signature",
      "completed": false,
      "secret": true
    }
  ],
  "features": {
    "passives": [
      "<strong>Annotated Prey.</strong> Creatures of your Monster Grimoire types are studied creatures for you. You add the relic bonus to Initiative rolls and Intelligence or Wisdom checks concerning those creature types.",
      "<strong>Opening Read.</strong> When you roll Initiative, choose one creature you can see. It becomes a studied creature for you until combat ends. Once you use this feature, you cannot use it again until you finish a Long Rest. Temporary study granted by this relic also applies to Knowledgeable Defense and Lair Sense, but never grants eligibility for Grave Strike.",
      "<strong>Punishing Study.</strong> When your Studied Response attack hits, it deals extra Psychic damage equal to the relic bonus, and the creature has Disadvantage on the triggering attack.",
      "<strong>Expose the Breach.</strong> Once on each of your turns, when you hit a studied creature with a weapon attack, you expose its weakness until the start of your next turn. The next weapon attack by an ally that hits it during that time deals an extra 2d8 Psychic damage."
    ],
    "actives": [
      "<strong>Mark the Weakness.</strong> Bonus Action, 1 charge. Choose one creature you can see within 60 feet. Your next weapon attack against it before the end of your next turn has Advantage. If it is a studied creature, that attack ignores Resistance to its damage and deals an extra 3d8 Psychic damage on a hit.",
      "<strong>Second Response.</strong> No Action, 2 charges. After hitting with your normal Studied Response, you can make one additional Studied Response without spending your Reaction before the start of your next turn. It is expended whether it hits or misses. You can make only one additional Studied Response granted by this relic per round. It must answer a separate attack, cannot trigger Slayer's Aid, and cannot grant another additional Studied Response.",
      "<strong>Brace Against the Dark.</strong> Reaction, 3 charges. When you fail a saving throw, reroll it as an Intelligence saving throw. If a studied creature caused the saving throw, make the reroll with Advantage. You must use the new result.",
      "<strong>Killing Ground.</strong> Bonus Action, 4 charges. Each studied creature of your choice within 30 feet must make a Wisdom saving throw against your relic save DC. On a failure, it is Frightened of you and cannot take Reactions until the end of your next turn. Immunity to Frightened does not prevent the loss of Reactions."
    ],
    "avatar": "<strong>Avatar of the First Slayer.</strong> Bonus Action, 8 charges, 1 minute. Silver plates unfold into spectral pages around you. You gain a flying speed of 30 feet with Hover and resistance to Psychic damage. Every hostile creature counts as a studied creature for you. Once on each of your turns, your weapon hit deals an extra 1d8 Psychic damage. Once per round, you can make one additional Studied Response without spending your Reaction, subject to the same restrictions and shared limit as Second Response.",
    "signature": "<strong>Name the Beast.</strong> Bonus Action, once per Long Rest, 1 minute. Name one creature you can see within 120 feet. It becomes a studied creature for you, cannot regain hit points, and your weapon attacks against it have Advantage and ignore Resistance to their damage. Once per round, when it damages you or an ally you can see within 60 feet, you can reduce the damage taken by one such creature by your Monster Hunter level. This requires no action. The effect ends early if the named creature dies."
  },
  "dreams": [
    {
      "id": "second_tracks",
      "stage": "dormant",
      "affinityMin": 100,
      "title": "The Second Tracks",
      "text": "You follow a trail through the snow. A second set of tracks follows yours."
    },
    {
      "id": "book_without_names",
      "stage": "awakened",
      "affinityMin": 300,
      "title": "The Book Without Names",
      "text": "A thousand creatures stare from the pages of a book. Each waits to be understood."
    },
    {
      "id": "sleeping_village",
      "stage": "exalted",
      "affinityMin": 750,
      "title": "The Sleeping Village",
      "text": "Every window is dark. Beyond the last house, a solitary figure keeps watch."
    },
    {
      "id": "veskra",
      "stage": "signature",
      "affinityMin": 1000,
      "title": "Vesk'ra",
      "text": "A weary hunter hands you a lantern and closes her eyes for the first time."
    }
  ],
  "memories": [
    {
      "id": "first_footprint",
      "title": "The First Footprint",
      "locked": true,
      "text": "Someone knelt beside a track that belonged to no known beast."
    },
    {
      "id": "warning_bell",
      "title": "The Warning Bell",
      "locked": true,
      "text": "A village woke moments before the darkness reached its doors."
    },
    {
      "id": "wrong_monster",
      "title": "The Wrong Monster",
      "locked": true,
      "text": "The creature they hunted had been guarding the children."
    },
    {
      "id": "unanswered_call",
      "title": "The Unanswered Call",
      "locked": true,
      "text": "A hunter followed distant cries and returned to an empty home."
    },
    {
      "id": "longest_watch",
      "title": "The Longest Watch",
      "locked": true,
      "text": "A lantern burned through a hundred winters."
    }
  ],
  "quotes": {
    "positive": [
      "Look again.",
      "You saw it.",
      "They will sleep tonight.",
      "You knew when to stop."
    ],
    "negative": [
      "You missed the signs.",
      "It was afraid of you.",
      "You wanted a trophy.",
      "Who kept the watch?"
    ],
    "neutral": [
      "Listen.",
      "Count the tracks.",
      "Something has changed.",
      "Silence has a shape."
    ],
    "signature": [
      "I know what waits beyond the light.",
      "Nothing passes us unseen.",
      "Tonight, I can sleep."
    ]
  },
  "signatureCeremony": {
    "title": "Vesk'ra Awakens",
    "text": [
      "You stand beyond the last house of a sleeping village.",
      "A weary hunter holds a lantern against the endless dark.",
      "She asks what you see, and you name every shape beyond the light.",
      "She places the lantern in your hands and walks home.",
      "The name burns behind your eyes: Vesk'ra, The Eye That Named the Dark."
    ]
  },
  "lore": {
    "origin": "Vesk'ra is the memory of the first mortal who stepped beyond the firelight to discover what the darkness held.",
    "hiddenSorrow": "Vesk'ra once pursued a terrible creature through the night. When she returned, the people she had sworn to protect were gone.",
    "knownRumor": "Veteran hunters say the bandolier grows cold when something nearby is pretending to be harmless.",
    "appearanceDormant": "A weathered dark-brown leather bandolier with narrow pouches, tarnished silver clasps, and a closed eye engraved on its central buckle.",
    "appearanceAwakened": "The silver eye opens around a pale violet stone. Fine silver stitching forms unfamiliar tracks along the leather strap.",
    "appearanceExalted": "Black leather overlaps engraved silver plates. Translucent violet pages unfold above the shoulder, displaying shifting silhouettes of strange creatures.",
    "appearanceSignature": "A diagonal mantle of midnight leather and floating silver plates crosses the chest. A luminous violet eye opens above the heart, surrounded by a slowly turning halo of spectral script."
  }
}
```

---

**Final recommendation:** These versions are ready for the module's content layer. Both follow the existing progression, retain their class-specific identities and preserve the three balance safeguards. The Gauntlet trades Stored Brilliance for Arcane Vise, and the Bandolier retains its once-per-Long-Rest Opening Read to keep temporary study meaningful outside its Avatar.

Both JSON objects contain the requested structure, eleven affinity events each, five hidden requirements, four dreams, five memories, fifteen quotes, five ceremony lines and seven lore fields. The automation classifications remain recommendations pending inspection of the module's actual hooks.