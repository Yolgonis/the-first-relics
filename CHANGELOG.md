# Changelog

## v1.0.7

- Fixed: **Blessing** (Vestments of the First Saint) says "until the end of your next turn", but its bonus lasted a full minute. It now lasts as written. Vestments already in a world keep the old effect until their form changes, or until you use **Rebuild Existing Relics** in the Control Panel.

## v1.0.6

- Fixed: **The World Shall Kneel** (Crown of the Conqueror) did not stop Reactions. It set a Midi-QOL flag that Midi-QOL does not read; the effect now carries dnd5e's No Reactions icon, which Midi-QOL recognizes.
- Fixed: **Chain of Binding** (Chains of the Patron), **Briar Snare** (Cloak of Fey Paths) and **Royal Decree** (Crown of the Conqueror) say "until the end of your next turn", but their conditions ended at its start. They now last as written.
- Relic items already in a world keep their old effects until their form changes, or until you use **Rebuild Existing Relics** in the Control Panel.
- For add-on authors: a `runtime` entry can set `expiry: "turnEnd"`, so a one-round condition lasts until the end of the bearer's next turn, and `conditionImg`, the icon of the applied effect.

## v1.0.5

- Nine hidden requirements no longer ask for a particular monster, a tally or a lucky fight. They now look at a choice the bearer makes, so they can come up in ordinary play:
  - **Aegis of the Dawn:** "Win a boss battle below 10 HP" and "Refuse to abandon a battlefield" are now "Stand your ground for others when you could have escaped" and "Take a danger upon yourself in an ally's place".
  - **Bands of the Inner Dragon:** "Take no damage in three combats" is now "Keep control of yourself when you have every reason to be angry".
  - **Cloak of the Umbral Veil:** "Remain unseen across three combats" is now "Change the outcome of a critical moment without anyone noticing".
  - **Heart of Yggdrasil:** "Heal 100 people" is now "Help a community recover from sickness or disaster".
  - **Vestments of the First Saint:** "Heal 1000 HP total" is now "Give your healing to another when you need it yourself".
  - **Blood of the First Dragon:** "Defeat an ancient dragon", "Return from 0 HP three times" and "Stop a major threat alone" are now "Hold to your own will before a being far more powerful than you", "Face the same threat again after a crushing defeat" and "Play a decisive part in stopping a major threat".
- The requirement ids are unchanged, so macros keep working and a requirement you had already ticked stays ticked.
- Fixed: the Affinity Dashboard never showed the hidden requirements, dreams and memories, so a requirement could only be ticked from a macro and the Final Form was out of reach without one. They are now on a new **Secrets** tab. Dreams sent from there are whispered to the players who carry the relic; memories are posted to chat for everyone.
- Fixed: the dashboard's timeline was missing as well. The **Affinity** tab now lists the relic's last ten changes.

## v1.0.4

- The Universal Relic Bonus now also raises the save DCs of the bearer's own features. dnd5e already applied it to spells and to features whose DC is set to an ability, but not to features whose DC is written as a formula: the 2024 Monk's Elemental Strikes, Grapple and Shove on Unarmed Strike, and other class features like them stayed at their base DC. A relic's own abilities and fixed DCs such as a magic item's are unchanged. The line is added to a relic item's description the next time the item changes form.

## v1.0.3

- Relic effects now target the dnd5e 6 fields directly: speeds (`movement.speeds.*`), truesight (`senses.ranges.truesight`), the concentration and Constitution save bonuses (`concentration.roll.bonus`, `abilities.con.save.roll.bonus`) and initiative (`init.roll.bonus`). The old paths still worked through dnd5e's compatibility layer, which dnd5e 7 removes. Relic items already in a world keep their effects until their next stage change rebuilds them.

## v1.0.2

- Fixed: in a world with DAE, every CUSTOM effect change raised "TFR_CUSTOM_BOOLEAN_KEYS is not defined" in the console (since 1.0.0). The hook that resolves hover from older relic effects referred to a constant that had been renamed.

## v1.0.1

- With several GMs connected: a change that timed out because the active GM's browser tab was frozen is no longer applied when that tab wakes up. Before, the GM who asked was told nothing had changed, and the change arrived up to a minute later.

## v1.0.0

First stable release. Before it, the module was installed into an empty world, upgraded from 0.9.6 in a world with relics in play, and run with two GMs and a player connected at once; the fixes below came out of that.

- **Hover now works without DAE.** The avatar forms set hover with a change that only DAE resolved, so in a world without it the bearer could fly but not hover. Existing relic items are corrected on load.
- **Two GMs can no longer overwrite each other.** With several GMs connected, relic progress is written by the active GM's client and the others send their changes there. Before, two awards given at the same moment could count once, and two GMs crossing a threshold together could leave the bearer with two copies of the relic.
- **Players no longer see permission errors.** Using a relic ability from a macro tried to write the relic's timeline from the player's client, and `setRelicAffinity` from a player failed with a raw Foundry error; the first is now skipped, the second answers that only a GM can change Affinity.
- **A supported macro API.** `FirstRelics` now carries the 33 functions documented in the README, plus `FirstRelics.version`; they keep working across 1.x. The other 77 (audits, one-off migrations, maintenance helpers) moved to `FirstRelics.dev` and may change in any version. **If a macro of yours calls one of those, add `.dev`.**
- The GM is told on load when the world holds relic items whose relic no enabled module provides, for example after an add-on was disabled.

## v0.12.0

- This module now ships the twelve relics of the Player's Handbook classes. The Gauntlet of the First Maker and the Bandolier of the First Slayer, added in 0.9.0, are no longer part of it; they have moved to a separate add-on, [The First Relics: Expanded Classes](https://github.com/Yolgonis/the-first-relics-expanded). A world that holds those two items keeps them and their progress; install and enable the add-on to keep them working.
- Other modules can now add relics: `src/extension-api.js` exports `TFRRegisterRelic` and the tables an add-on can extend. A registered relic is created, synced, checked for compatibility and smoke-tested like the built-in ones.
- A relic's form art is looked up beside its icon, in whichever module ships it.

## v0.11.1

- The README is now a guide: a five-minute quickstart, a worked example from Dormant to Awakened, the GM's tools, what players see, backups and upgrading, and known limits, with screenshots.
- New [automation page](docs/AUTOMATION.md) listing, relic by relic, what the module automates and what stays with the GM. It is generated from the module's own definitions.
- The Compatibility Smoke Test now skips the checks that need the game canvas, with a reason, when the canvas is disabled, instead of reporting them as failed.
- The manifest links to the README and changelog and records the dnd5e version the module was verified with.

## v0.11.0

- Avatar damage is now added to the damage roll automatically for six relics, with its once-per-turn limit tracked in combat:
  - Girdle of the Unbroken: barbarian level as force damage on a melee weapon hit.
  - Chains of the Patron: warlock level as necrotic damage on a warlock spell or Eldritch Blast (pact weapons stay GM-resolved).
  - Aegis of the Dawn: 2d8 radiant on a weapon hit. This replaces an effect that added the dice to every melee hit and never to ranged ones.
  - Blood of the First Dragon: 2d10 on any damage roll, as fire (change the type on the roll for cold or lightning). This replaces an effect that only applied to melee weapon attacks.
  - Gauntlet of the First Maker: artificer level as force damage on an attack or Artificer spell, once on each of your own turns.
  - Bandolier of the First Slayer: 1d8 psychic on a weapon hit, once on each of your own turns.
- The rider works without Midi-QOL or DAE. Outside combat there are no turns, so it is added to every qualifying roll.
- Three abilities that reroll your own failed save now roll it for you: Refuse the Fall (asks which of Strength, Constitution or Wisdom failed), Pay the Difference (asks which save; the necrotic cost is still applied by hand) and Brace Against the Dark (rolls the Intelligence save). The normal roll dialog opens, so advantage can be chosen there.
- The Compatibility Smoke Test now also checks every avatar damage rider.

## v0.10.1

- New **Quick Affinity Award** window (Alt+R, or the bolt tool in the Token controls). It opens on the relic carried by the selected token, filters that relic's affinity events as you type, and applies one with a click; a custom amount with a note works too.
- **Undo last change** takes back the newest Affinity change.
- Relics can speak: an award can whisper one of the relic's own approving or disapproving lines to the players who carry it. Off by default, switchable per award, with a cooldown so a run of awards does not flood the chat.
- **Session summary** shows what changed for every relic in the last 12 hours and can be whispered to the GM chat.

## v0.10.0

- New **Bearer's Journal** for players. A player whose character carries a relic can open it from the relic's item sheet or the Token controls and see the relic's form and mood, a line in its voice, the dreams it has sent, the memories it has shared, and the deeds it approved or did not approve. Hidden requirements, GM notes, unrevealed dreams and memories and manual Affinity edits are never shown, and the true name stays sealed until the Final Form.
- A GM opens the same view for any relic with **Bearer's Journal** on the Affinity Dashboard.
- Affinity events applied from the event list are recorded as deeds for the journal. Three new world settings: journal on or off, deeds on or off, and exact Affinity numbers (off by default).

## v0.9.10

- The Final Form now needs the relic's hidden requirements as well as 1000 Affinity. Before, reaching 1000 unlocked it whether or not the requirements were completed; they were only checkboxes on the dashboard. A relic at 1000 Affinity with open requirements stays Exalted, and the GM is told which requirements are left.
- Completing the last requirement of a relic at 1000 Affinity unlocks the Final Form (after the usual confirmation).
- A relic that is already in its Final Form keeps it while its Affinity stays at 1000, so worlds that unlocked it before this version lose nothing, and clearing a requirement afterwards does not take it away.
- Opening the Affinity Dashboard no longer writes to the world when nothing needs fixing.

## v0.9.9

- Awarding Affinity no longer rebuilds the relic item unless the relic changes form. Before, every Affinity change deleted and recreated the item on the character, even a +10 that crossed no threshold.
- The GM is now asked before an Affinity change moves a relic to another form, and is shown the new bonus and charges, the abilities unlocked or locked again, and who carries the relic. This also stops a Final Form from being announced in chat by accident. Macros can pass `{ confirm: false }`.
- Relic progress is backed up: the last 30 entries replaced by an Affinity change are kept (`FirstRelics.listProgressBackups()`, `FirstRelics.restoreProgressBackup(index)`), and everything can be exported to a JSON file from the GM Control Panel and imported again (`FirstRelics.exportProgress()`, `FirstRelics.importProgress(text)`).
- Two Affinity awards made at almost the same moment are now both counted; before, the second could overwrite the first.

## v0.9.8

- New **Compatibility Smoke Test** (GM Control Panel, or `FirstRelics.runSmokeTest()`). After a Foundry or dnd5e update it runs the real workflow behind each of the 34 hook-driven passives on temporary characters and reports what passed, failed, was skipped or needs a manual look. Two passives stay manual: Banner of Order (the GM picks allies in a dialog) and Endless Spring (needs tokens on a scene).
- The test cleans up after itself: its characters, combats and chat cards are deleted, and relic progress and the world clock are left as they were. It refuses to start while a combat is running.
- A test in the suite keeps the scenario list complete, so a new hook-driven passive cannot be added without a live check or a stated reason.

## v0.9.7

- New compatibility check. When a GM loads the world, the module verifies that the installed dnd5e version still has every field it relies on and that each of the relics' Active Effect changes still alters a character. A problem is reported to the GM with the relic features it affects, instead of those features silently doing nothing after a system update. `FirstRelics.checkCompatibility()` prints the full report.
- Stoneheart Surge, Borrowed Ruin and Arrow of the First Hunt now state their damage (an extra 4d8) in the text; the abilities always rolled it.
- Every relic definition is now checked for consistency by the test suite (ability types, costs, targets and dice, effect keys, and the text against the definition).

## v0.9.6

- A relic now works only for a bearer of its class at every stage. Two gaps are closed:
  - An Exalted relic no longer requires attunement, which let any class equip it and gain its bonuses and passives. A bearer without the relic's class now always needs attunement, and only a GM can grant it.
  - A relic's abilities could be used without attuning to it. They are now locked until the bearer is attuned.
- Players can no longer change whether a relic requires attunement; only a GM can.
- An Exalted relic's description now names its class ("Artifact, usable only by a Barbarian").
- Existing relic copies on actors are corrected the next time a GM loads the world. A GM can still make an exception by attuning the relic to a bearer of another class.

## v0.9.5

- Fixed the save DC of relics whose class has no spellcasting. Their save abilities borrowed the bearer's spell save DC, which for such a bearer is only 8 + proficiency bonus. The relic save DC is now 8 + proficiency bonus + ability modifier + relic bonus: Intelligence for the Bandolier of the First Slayer (Killing Ground), Strength for the Girdle of the Unbroken (Earthshaker Leap). Existing copies pick this up the next time their stage changes or they are rebuilt.

## v0.9.4

- Fixed the class spell passives never triggering on dnd5e 6: Arcane Edge (Wizard), Elemental Wrath (Sorcerer), Primal Wrath (Druid), Dissonant Edge (Bard), Radiant Sermon (Cleric), Arcane Calibration (Artificer) and the warlock-spell part of Borrowed Power. dnd5e 6 records a spell's class in a different field; the module now reads it, and counts a subclass's spells as spells of its class.

## v0.9.3

- The Bandolier of the First Slayer's true name is now "Vesk'ra, The Vigil That Named the Dark", completing the removal of its eye motif.

## v0.9.2

- New art and appearance text for the Bandolier of the First Slayer: the eye motif is gone, replaced by a monster hunter's kit of vials, stakes, silver specimen plates and a fang trophy.

## v0.9.1

- The Gauntlet of the First Maker and the Bandolier of the First Slayer now have their own art: an icon and an image for each of the four forms.
- Existing copies of the two relics switch to the new item image the next time a GM loads the world.

## v0.9.0

- Two new relics, bringing the set to fourteen:
  - **Gauntlet of the First Maker** (Artificer, *Eberron: Forge of the Artificer*). Built around Tinker's Magic, Flash of Genius and Replicate Magic Item. Restless Workshop (temporary hit points and a feature use back at initiative) and Arcane Calibration (Intelligence modifier + relic bonus on Artificer spell damage and healing, once per turn) are automated; features that depend on items the bearer replicated for other characters stay GM-resolved.
  - **Bandolier of the First Slayer** (Monster Hunter, *Grim Hollow: Player's Guide*). Built around Monster Grimoire and Studied Response. The initiative bonus, Killing Ground's save and the avatar's flight and resistance are automated; which creatures count as studied stays GM-resolved. The relic names the class's features only; you need the class's own source to use it.
- Both new relics use the art of an existing relic until their own art is added.
- A save ability can now carry damage dice (rolled on a failed save, half on a success); Arcane Vise uses it.
- Class-restricted attunement now matches class names with spaces ("Monster Hunter") and writes the right article ("an Artificer").
- The "12 Relic QA Matrix" is now the "Relic QA Matrix".

## v0.8.1

- All relic art is now WebP instead of PNG: the module download shrinks from about 26 MB to about 4 MB and item images load faster for players.
- Existing relic items and their effects are pointed at the new files the next time a GM loads the world. An item whose image was replaced with your own is left alone.

## v0.8.0

- A relic's item image now follows its form: each relic has its own art for Dormant, Awakened, Exalted and Final Form, and the image changes when the relic advances or falls back.
- Existing relic items switch to the art of their current form the next time a GM loads the world. An item whose image was replaced with your own is left alone.
- `FirstRelics.syncStageImages()` runs the same update on demand.

## v0.7.6

- Requires Foundry VTT 14 (the dnd5e 6 system does not run on v13); the manifest and README now say so.
- The module's internal version constant matches the manifest again, so the built-in release check no longer reports a version mismatch.
- Removed unused icons: the old flat PNG and SVG set under `art/icons/`. The First Hunt mark effect now uses the Cloak's painted icon.
- Removed the paused Turkish translation sources and other development-only files from the repository.

## v0.7.5

- Relic effects now use the dnd5e 6 bonus keys (`system.rolls.attack.*.bonus`, `system.rolls.damage.*.bonus`, `system.rolls.ability.*.bonus`) instead of the deprecated `system.bonuses.*` ones, so DAE no longer logs deprecation warnings for relic bearers. Bonus values are unchanged; existing relic items are updated the next time they synchronize.
- Requires dnd5e 6.0.0 or later.

## v0.7.4

- Foundry 14: no longer reads the deprecated `CONST.ACTIVE_EFFECT_MODES` or the numeric `mode` of an effect change, so the two deprecation warnings at world load are gone. Effect data is unchanged.

## v0.7.3

- Cloak chat automation (Fey Step and the other cloak abilities) now runs only for the active GM, so it no longer triggers twice when two GMs are connected.

## v0.7.2

- Dashboard polish: sentence-case summary labels, underline tabs, aligned fact list on Overview and Affinity, quieter attunement and personality boxes.

## v0.7.1

- Relic features that repeated a feat from the campaign's sources were replaced:
  - Mantle of the First Seer: Perfect Concentration (War Caster) becomes Unshaken Mind: the relic bonus on concentration saves and psychic resistance, automated.
  - Blood of the First Dragon: Draconic Blood (+1 hit point per level, Tough) now gives fire resistance and the relic bonus on Constitution saves, automated.
  - Bands of the Inner Dragon: Dragon Hide (+Monk level hit points, Tough) now grants Wisdom modifier + relic bonus temporary hit points at the start of each of your turns in combat, automated. Dragon's Grip loses the free movement of a grappled creature (Grappler); a creature you grapple can't take reactions instead.
  - Chains of the Patron: Forbidden Lore (an extra Eldritch Invocation, Eldritch Adept) now makes you immune to charmed and frightened and raises your spell save DC by 1, automated.
- Bands of the Inner Dragon: Dragon Seizes no longer makes a reaction grapple, which the Grappler feat already covers. When a creature within your reach hits or misses you with a melee attack, it takes force damage equal to two Martial Arts dice (automated), and a creature you are grappling can't escape until the start of your next turn.

## v0.7.0

- Foundry v14 / dnd5e 6 support: relic abilities used from their dnd5e usage card ran no helper (no Focus, Sorcery Points, temporary hit points, slots and so on), because dnd5e 6 cards carry the activity in `message.system.activity` and have empty content and flags. The ability is now read from the card's activity first; the old flag, name and badge matching remains for dnd5e 5 cards. Fey Step and the Cloak quick-use routing use the same lookup.
- `compatibility.maximum` is 14.999.

## v0.6.0

- All twelve relics were redesigned around their class resources (Focus, Hunter's Mark, spell slots, Sorcery Points, Divine Smite and Lay on Hands, Sneak Attack, Wild Shape, Bardic Inspiration, Rage, Second Wind and Action Surge, Pact Magic, Channel Divinity).- Redesigned the Bands of the Inner Dragon (Monk) around grappling, Focus Points, survival and damage. The old features (Centered Mind, Perfect Motion, Body Beyond Limits, Flow State, Dragon Breath, Iron Soul, Hundred Forms) are replaced.
  - Passives: Dragon's Grip (grapple up to Huge, disadvantage on escape, no extra movement when moving a grappled creature), Breath Between Blows (regain 1 Focus Point when a creature fails a save against your Monk features or grapple/shove, relic bonus uses per short or long rest), Dragon Hide (hit point maximum + Monk level, automated) and Dragon's Fang (relic bonus force damage on hits, automated for all melee weapon attacks).
  - Actives: Dragon Seizes (reaction grapple), Still Breath (regain relic bonus + 1 Focus Points, automated), Coiled Scales (reaction, +5 AC until your next turn, automated) and Perfect Strike (no action, extra force damage equal to four Martial Arts dice).
  - Inner Dragon Manifest also lets you grapple two creatures, damages grappled creatures and restores 1 Focus Point at the start of each of your turns (automated in combat). Dragon Unbound restores all Focus Points, lowers Monk feature costs by 1 and gives resistance to all damage except psychic, immunity to grappled, restrained and stunned, and a 19–20 critical range.
- Relic damage abilities can roll a formula (such as `4@scale.monk.die`) instead of fixed dice.
- Fixed ability helpers that scale with the relic bonus (temporary hit points, Focus Points) using the Exalted bonus on Final Form relics instead of the Final Form bonus.
- Fixed hover never turning on for relic flight (avatars of the Bands, Girdle, Mantle, Cloaks, Chains and Blood of the First Dragon). With DAE active, an OVERRIDE "true" on a boolean field was evaluated to "1" and read as false; hover is now written in CUSTOM mode and applied by the module.
- Fixed relic abilities whose chat card badges match another ability (such as a bonus action on yourself next to the avatar) not running their helper; the ability is now read from the activity recorded on the card.
- Redesigned the Cloak of Fey Paths (Ranger) around Hunter's Mark. The old Hunter's Instinct, Path of the Wild, Predator's Patience and Nature's Pursuit are replaced.
  - Passives: Unbroken Mark (Hunter's Mark doesn't require concentration, automated), Shroud of Leaves (temporary hit points equal to Wisdom modifier + relic bonus when you cast or move Hunter's Mark, automated), Marked Quarry (the Hunter's Mark die grows a step, or adds the relic bonus from d10, automated on the Hunter's Mark damage roll) and Eternal Hunt (tracking, no invisibility, ignores half and three-quarters cover).
  - Actives: Arrow of the First Hunt works after any weapon hit and moves Hunter's Mark; Glamour Veil (reaction, disadvantage on the attack and a counterattack on a miss) replaces Nature's Pursuit; Briar Snare is used after a weapon hit instead of costing an action.
  - The avatar keeps Hunter's Mark on two creatures, doubles its damage dice (automated) and empowers the Primal Companion; the signature maximizes Hunter's Mark damage (automated) and grants an extra attack.
- The GM Control Panel's Cloak quick use now runs the Glamour Veil, avatar and signature through the shared relic runtime, so it applies the same effects as the item.
- Redesigned the Mantle of the First Seer (Wizard) so it works for every school instead of only divination spells. Scholar's Insight, Eyes Beyond Time, Echo of Tomorrow and Spell Insight are replaced.
  - Passives: Perfect Concentration (advantage on every concentration save, automated), Living Chronicle (once per turn, temporary hit points when you cast a spell of 1st level or higher, automated), Prepared Mind (once per long rest, regain a spell slot up to the relic bonus when combat starts, automated) and Arcane Edge (once per turn, Intelligence modifier + relic bonus to a wizard spell's damage, automated).
  - Actives: Veil of Possibility (reaction, +5 AC until your next turn, automated) and Rewrite the Page (bonus action, regain a spell slot up to the relic bonus, automated); Moment of Clarity and Threads of Fate stay.
  - The avatar's free spell is any wizard spell of 3rd level or lower instead of a divination spell.
- Redesigned the Blood of the First Dragon (Sorcerer) around Sorcery Points, Metamagic and Innate Sorcery so it works for every subclass. Ancient Scales, Unyielding Will, Dragon Soul, Draconic Roar and Wings of the First Dragon are replaced.
  - Passives: Wellspring (Sorcery Points equal to the relic bonus when combat starts, automated), Draconic Blood (unchanged), Twin Heart (a free 1-point Metamagic once per turn, relic bonus uses per long rest) and Elemental Wrath (once per turn, Charisma modifier + relic bonus to a sorcerer spell's damage, automated).
  - Actives: Kindled Sorcery (regain an Innate Sorcery use, automated) and Blood Tithe (regain relic bonus + 2 Sorcery Points, automated); Burning Blood now also applies to spell attacks; Primordial Breath stays.
  - The avatar lowers Metamagic costs by 1; the signature restores all Sorcery Points and applies resistance to all damage and a 19–20 critical range for weapons and spells (automated).
- Relic abilities can restore uses of a class feature by its identifier (Focus Points, Sorcery Points, Innate Sorcery).
- Redesigned the Crown of the Conqueror (Paladin) around Divine Smite, Lay on Hands and Channel Divinity, and removed its overlapping fear, charm and Wisdom save protections. Royal Presence, Sovereign Aura, Rally and Banner Unbroken are replaced.
  - Passives: Crowned Smite (Divine Smite deals an extra 1d8 radiant + relic bonus, automated), Banner of Order (unchanged), King's Mercy (five times the relic bonus back into Lay on Hands when combat starts, automated) and Commander's Resolve (unchanged).
  - Actives: Crown's Judgment (no action after a melee hit, 3d8 radiant, automated) and Divine Mandate (regain a Channel Divinity use, automated); Royal Decree and March of Kings now cost a bonus action instead of an action.
  - The avatar adds 1d8 radiant to melee weapon hits (automated) and widens Aura of Protection by 10 feet instead of granting fear and charm save bonuses.
- The Crown's damage abilities now deal radiant damage instead of force.
- Redesigned the Cloak of the Umbral Veil (Rogue) around Sneak Attack and Cunning Strike, and removed its dependence on dim light and darkness. Shadow Walker, Veil of Silence, One With Darkness and Living Darkness are replaced.
  - Passives: Deepened Shadows (one extra Sneak Attack die, automated), Umbral Shroud (the first damage you take each round is reduced by Dexterity modifier + relic bonus, automated), Cunning Shadow (one Cunning Strike effect per turn costs one fewer die) and Unseen Hunter (unchanged).
  - Actives: Shadow Step no longer needs a shadow; Second Shadow (reaction weapon attack that can carry Sneak Attack) is new; Fade Away now costs 3 charges; Death From Silence is used after a Sneak Attack hit instead of costing an action.
  - The avatar lets you apply Sneak Attack twice per turn to different creatures and Hide as a bonus action in any light.
- Redesigned the Heart of Yggdrasil (Druid) around Wild Shape and moved it away from the Cleric's healer role. Living Sap, World Tree's Gift, Verdant Bloom and Forest Guardian are replaced.
  - Passives: Nature's Blessing (unchanged, now first), Endless Seasons (regain a Wild Shape use when combat starts, automated), Endless Spring (unchanged) and Primal Wrath (once per turn, Wisdom modifier + relic bonus to a druid spell's damage, automated; Wild Shape attacks are GM-resolved).
  - Actives: Rooted Focus (reaction, a failed concentration save succeeds) and Bark of Yggdrasil (bonus action, +2 AC and bludgeoning, piercing and slashing resistance in any form, automated); Nature's Embrace and Roots of Eternity stay.
  - The avatar adds 1d8 poison to weapon and Wild Shape attacks (automated) and keeps Wild Shape uses from being spent, instead of healing nearby allies each turn.
- Redesigned the Lyre of the First Song (Bard) around Bardic Inspiration and removed its overlapping save and fear auras. Echo of Inspiration, Song of Courage, Melody of Unity and Verse of Silence are replaced, and Song of Rest is renamed Rallying Chord.
  - Passives: Endless Refrain (regain a Bardic Inspiration use when combat starts, automated), Resounding Chord (the Bardic Inspiration die grows one step up to d12, automated), Symphony Eternal (unchanged) and Dissonant Edge (once per turn, Charisma modifier + relic bonus to a bard spell's damage, automated).
  - Actives: Rallying Chord now costs a bonus action; Encore (regain two Bardic Inspiration uses, automated) is new; Chorus of Creation now costs a bonus action; Ballad of Heroes stays.
  - The avatar gains hover, lets you give Bardic Inspiration without a bonus action and use it after a success, instead of granting advantage against charm and fear.
- Fixed relic abilities used from their chat card running another ability's helper when the relic's name contains that ability's name (Encore on the Lyre of the First Song ran The First Song). The ability is now read from the activity recorded on the card first, and the badge and name matching is only a fallback for older cards.
- Redesigned the Girdle of the Unbroken (Barbarian) around Rage, damage types Rage doesn't resist, bonus action pressure and enemies out of reach. Unyielding Core, Stand Again, The Unbroken Does Not Kneel, Stand and Hold the World are replaced.
  - Passives: Primal Hide (while raging, resistance to acid, cold, fire, lightning, poison and thunder, automated), Undying Fury (regain a Rage use when combat starts, automated), Will Before Wound (unchanged) and Thunderous Fury (Rage Damage bonus + relic bonus, automated).
  - Actives: Primal Surge (enter Rage without a bonus action and move half your speed) and Earthshaker Leap (bonus action leap to a creature, even a flying one; Strength save or prone, automated) are new; Stoneheart Surge and Refuse the Fall stay.
- Redesigned the Aegis of the Dawn (Fighter) around Second Wind, Action Surge and the subclass dice, keeping its guardian theme. Dawn's Endurance, Unbroken Wall, Stand Firm, Bastion of Resolve and Break the Darkness are replaced.
  - Passives: Second Dawn (regain a Second Wind use when combat starts, automated), Guardian's Burden (unchanged), Dawnblade (relic bonus radiant damage on weapon hits, automated) and First Light (unchanged).
  - Actives: Tactical Renewal (regain a Superiority Die or Psionic Energy die, or a Second Wind use, automated), Surge of Dawn (regain an Action Surge use, automated) and Sunbreak Strike (no action after a weapon hit, 4d8 radiant) are new; Dawn Barrier stays.
  - The avatar now hovers and lets you give your weapon a second Weapon Mastery property.
- A relic ability can restore uses of the first class feature it finds from a list of identifiers.
- Redesigned the Chains of the Patron (Warlock) around Pact Magic slots and Eldritch Invocations, so it works for every patron. Read the Fine Print, Price Paid (a copy of the Fiend's Dark One's Blessing), No Master But the Price and Patron's Glance are replaced.
  - Passives: Borrowed Power (unchanged), Pact Reservoir (regain a Pact Magic slot when combat starts, automated), Binding Ward (once per turn, warlock level + relic bonus temporary hit points when you spend a Pact Magic slot, automated) and Forbidden Lore (one extra Eldritch Invocation).
  - Actives: Unbroken Pact (reaction, keep concentration on a warlock spell) is new; Chain of Binding now costs a bonus action; Borrowed Ruin and Pay the Difference stay.
- Redesigned the Vestments of the First Saint (Cleric) around Channel Divinity and concentration. Beacon of Hope, Unyielding Spirit and Sanctuary of Dawn are replaced.
  - Passives: Gentle Light and Saint's Grace (unchanged), Font of Divinity (regain a Channel Divinity use when combat starts, automated) and Radiant Sermon (once per turn, Wisdom modifier + relic bonus to a cleric spell's damage, automated).
  - Actives: Steadfast Prayer (reaction, a failed concentration save succeeds) replaces Sanctuary of Dawn, whose effect gave bludgeoning, piercing and slashing resistance instead of the necrotic and radiant resistance its text described; Cleansing Light now costs a bonus action; Blessing and Wings of Mercy stay.
  - The avatar now hovers.

## v0.5.1

- The item sheet now says, under the attunement row, when the bearer lacks the relic's class, so players see it before they try to attune.
- Fixed relic item sheet adjustments on dnd5e 5 sheets: hiding the GM-only relic notes and the personality section, and trimming the mood history for players, were applied to the sheet's first field instead of the sheet and so did nothing.
- Relic data is fetched once per session instead of on every use.
- The Mantle of the First Seer, Girdle of the Unbroken and Chains of the Patron now show their automation summary in the Affinity Dashboard like the other relics.
- The relic id migration also covers relic items owned by unlinked tokens.
- Removed the unused `manacles-unbroken.svg` icon.

> Versions 1.0.0 through 1.5.0 below were published under the module's earlier numbering. The version was reset to the 0.x line with v0.5.1, so v0.5.1 follows v1.5.0.

## v1.5.0

- Each relic's game definitions (damage type, abilities, automation notes, passive effects and triggers, ability effects, runtime behaviour) now live in one file per relic under `src/relics/`, instead of being spread over seven tables in four files. Behaviour is unchanged: the tables the code reads are built from these files and were compared against the previous ones.
- Added automated tests that run without Foundry (`node --test "tests/*.test.mjs"`): progression thresholds, relic data consistency, class-gated attunement and the relic id migration.

## v1.4.1

- "Requires attunement by a <class>" is now enforced. A player cannot attune a relic to a character that has no levels in the relic's class; the attempt is cancelled with a warning. A GM can still attune it to anyone and gets a notice that it was an override. Relics that are already attuned are left as they are.

## v1.4.0

- The module code is now loaded as separate ES modules from `src/` instead of one generated 9,900-line file. `scripts/the-first-relics.js` is a three-line entry point, each part states what it imports and exports, and console errors point at the part and line they come from. There is no build step any more. Behaviour is unchanged.
- Fixed `FirstRelics.useSelectedRelicAbility()`, which called a helper that did not exist and always failed. It now uses the selected token's actor, or the user's character.

## v1.3.4

- The Girdle of the Unbroken now uses the relic id `girdle_unbroken` instead of the leftover `manacles_unbroken`. On world load the active GM client moves the saved relic state, existing Girdle items (world and actor inventories, including their activities) and the lore journal page to the new id automatically. Macros that pass the old id to the API must use `girdle_unbroken`.

## v1.3.3

- An open character sheet now refreshes right after a relic stage sync (Save in the Affinity Dashboard), so the relic item in the inventory updates without closing and reopening the sheet. The refresh looked only at legacy windows and missed dnd5e 5 sheets, which are ApplicationV2 windows.

## v1.3.2

- Removed the separate Sync Item Stage button from the GM Affinity Dashboard. Save already writes the affinity and syncs the relic item stage, so one button is enough.

## v1.3.1

- The GM Affinity Dashboard no longer closes when you press Save or Sync Item Stage. It refreshes in place with the saved values, at the same position and size and on the same tab. Changing the relic keeps the window position too.

## v1.3.0

- Automated the parts of situational passives that need no GM judgment; the judgment calls stay with the GM: Hunter's Instinct (relic bonus to Perception and passive Perception; the tracking bonus to Survival stays manual) and Path of the Wild (ignores nonmagical difficult terrain) on Cloak of Fey Paths; Scholar's Insight (Arcana and History; Investigation stays manual) and Perfect Concentration (advantage on concentration saves for divination spells, otherwise the relic bonus) on Mantle of the First Seer; Will Before Wound (while a Rage effect is active, the first damage each round is reduced by the relic bonus) on Girdle of the Unbroken; Borrowed Power (relic bonus once per turn to warlock spell and Eldritch Blast damage; pact weapons stay manual) on Chains of the Patron; and Banner of Order on Crown of the Conqueror, where the GM picks the allies in a dialog when combat starts.
- Per-round and per-turn limits follow the combat the actor is in, not the scene the GM is viewing.
- Added `FirstRelics.passiveStatus(actor)` to show which relic passives are unlocked, active and used.
- Ally aura passives are automated when the Aura Effects module is active: Royal Presence (you and allies within 30 feet add the relic bonus to Wisdom saves) on Crown of the Conqueror, Gentle Light (allies within 30 feet have advantage on death saves) on Vestments of the First Saint, and Echo of Inspiration, Song of Courage and Melody of Unity on Lyre of the First Song. Melody of Unity adds each ally's own proficiency bonus. Auras apply when a token enters range, as Aura Effects does for every aura. Without Aura Effects these passives stay GM-resolved.
- Event-triggered passive features are now automated: Dawn's Endurance (AC bonus during the first round of combat) and First Light (drop to 1 hit point instead of 0, once per long rest) on Aegis of the Dawn; Unseen Hunter on Cloak of the Umbral Veil (advantage and +2d8 necrotic on the first attack of each combat, with Midi-QOL and DAE); Living Sap (temporary hit points after a long rest), Nature's Blessing (extra healing received from chat-card healing) and Endless Spring (an ally within 30 feet drops to 1 hit point instead of 0, once per long rest) on Heart of Yggdrasil; Saint's Grace (proficiency bonus added to healing rolls) on Vestments of the First Saint; the temporary hit points of Living Chronicle on Mantle of the First Seer; and Price Paid (temporary hit points after reducing a hostile creature to 0 hit points with damage applied from a chat card) on Chains of the Patron. Once-per-long-rest uses are tracked on the relic item and reset by a long rest. Item descriptions mark which passives are automated and under which conditions.
- Always-on passive features are now automated as Active Effects on the relic item, unlocked by stage like the description (Dormant 2, Awakened 3, Exalted 4) and suppressed with the relic bonus when the relic is not attuned or refuses attunement: Blood of the First Dragon (hit point maximum +1 per level, +1 AC, advantage on Strength and Constitution saves, fire and cold resistance and frightened immunity), Bands of the Inner Dragon (advantage on concentration saves, +10 ft speed; jump distance stays GM-resolved), and Heart of Yggdrasil (poisoned and disease immunity). Automated passives are marked in the item description. Existing relic items receive the effects on load (`FirstRelics.syncPassiveEffects()`).
- Rewrote the templated content of eight relics (Aegis of the Dawn, Crown of the Conqueror, Bands of the Inner Dragon, Cloak of the Umbral Veil, Heart of Yggdrasil, Vestments of the First Saint, Blood of the First Dragon, Lyre of the First Song). Each now has its own personality, mood names, dreams, memories, quotes, origin, and true-name ceremony instead of a shared template such as "A vision of ... reaches the bearer" and "Good." / "No.". Dream and memory ids, stages, and affinity thresholds are unchanged.
- Rewrote the passive feature texts of the same eight relics as full rules sentences (for example "Dawn's Endurance: first round +relic bonus AC." became a complete description). Passives are descriptive and GM-resolved, as before; a few gaps were filled: Guardian's Burden and Commander's Resolve use your reaction, Banner of Order grants proficiency bonus + relic bonus temporary hit points, Living Sap grants temporary hit points (a long rest already restores all hit points), and per-combat or per-long-rest limits are stated explicitly.
- Fixed the hidden requirement label "Reach 1000 Resonance" to "Reach 1000 Affinity" on eight relics.
- Turkish localization is paused: the module ships in English only. The language infrastructure stays in place (interface strings, content overlays, the content language setting, which is hidden while only English ships).
- Added Turkish relic content: names, true names, features, ability names, lore, dreams, memories, mood maps, affinity events, hidden requirements, quotes, and the signature ceremony for all twelve relics (1427 strings). Content is loaded from `data/i18n/<lang>.json` as an overlay on the English data; ids, numbers, and automation data never change.
- Chat cards from the save resolver, ability helpers, and the Cloak of the Feywilds helpers (Briar Snare, Arrow / Marked by the First Hunt, Nature's Pursuit, Avatar of the First Hunt, Blessing of Sylvara) and the relic journal intro are now translated (394 interface strings).
- Activity detection, the Cloak chooser lock, and Fey Step handling also recognize localized ability names.
- Fixed: the Cloak-only "Use Notes" line was shown on all twelve relic descriptions.
- Fixed: in non-English worlds the Final Form audit and Final Form sync looked for the English text "15 charges" in item descriptions, so the release check failed and Final Form items were never treated as up to date.
- Added the world setting **Relic content language**. Relic items, descriptions, activities, effects, and the lore journal are written in this language whichever GM writes them; previously each GM's interface language was used, so a GM with an English client rewrote Turkish item descriptions in English on load and left the item names in Turkish. The setting is chosen on first load from the existing relic items.
- Fixed: the lore journal matched pages by name, so loading the world in another language added a second set of relic pages. Pages are now matched by relic id (or any known relic name for older pages), renamed in place, and duplicate generated pages are removed.
- Fixed: running Restore After Test Lab (or any stage sync) while the startup repairs were still running could rebuild the same relic copy twice and leave a duplicate item, and the startup Final Form sync could overwrite the restored relic state. Batch operations now wait for the startup repairs, rebuilds of one relic run one at a time, and an item already replaced by another rebuild is skipped.
- Fixed: the release check's dnd5e test read the old `systems` manifest field instead of `relationships.systems`.
- Development: the source now lives in 26 files under `src/` and is bundled into `scripts/the-first-relics.js` by `tools/build.cjs`. The shipped script is the same code plus comment markers.

## v1.2.0

- Added interface localization with English and Turkish language files. The GM Affinity Dashboard, GM Control Panel, status labels, and 180+ notifications now follow Foundry's language setting (290 strings).
- English source text stays in the code; `lang/en.json` is generated from it, so new strings cannot be forgotten. Relic content (names, powers, lore, chat cards) remains English for now.
- Two notifications that were written in Turkish in the source are now English in the source with Turkish translations.

## v1.1.10

- The GM Affinity Dashboard no longer overflows horizontally inside its window. An old minimum width written for the v1 dialog (760 px) was wider than the DialogV2 content area, which cut off right-aligned text and added a horizontal scrollbar.

## v1.1.9

- Fixed the GM Control Panel layout under DialogV2: its markup was a nested `<form>`, which the browser discarded inside the dialog's own form, dropping the panel's styling. Control buttons now also grow to fit their icon, label and hint instead of using Foundry v13's fixed button height.
- The GM Affinity Dashboard and Control Panel now scroll inside a fixed-height window with the Save / Sync / Close buttons pinned to the bottom.
- Run Diagnostics now compares each relic copy against the activity count for its own stage. Previously every Dormant or Awakened copy was reported as an issue because it was compared against the Exalted count.
- The scene-control button uses v13 `onChange` instead of the deprecated `onClick`.
- The standalone Control Panel opener is GM-only, like the dashboard.

## v1.1.8

- Moved the GM Affinity Dashboard and GM Control Panel from the deprecated v1 `Dialog` to Foundry v13 `DialogV2`, and replaced their jQuery wiring with plain DOM listeners. Behavior and layout are unchanged.
- Replaced the deprecated `FormApplication` settings-menu shim with an `ApplicationV2` shim that opens the dashboard.
- Cloak of Fey Paths locked-activity guards now also hook dnd5e 5's `ActivityChoiceDialog`, which replaced the old activity chooser; previously the guard only ran on legacy `Dialog` choosers.

## v1.1.7

- Resized all 60 painted relic PNGs (12 item icons and 48 stage illustrations) from 1254 px to 512 px, reducing the art folder from about 150 MB to about 27 MB. File names and paths are unchanged, so existing world and actor items keep their icons.

## v1.1.6

- Increased the 1000-Affinity Final Form Universal Relic Bonus from `+4` to `+5` for all twelve relics.
- Increased Final Form maximum charges from `10` to `15`; 750–999 Affinity remains Exalted at `+3` and `10` charges.
- Extended automatic Final Form migration, rebuild validation, Playtest Lab checks, and release audits to verify both the `+5` bonus and `15`-charge capacity.
- Expanded the GM lore journal with the full progression, attunement-refusal context, each relic's origin, rumor, hidden sorrow, and all four manifestations including Final Form; existing generated lore journals now refresh automatically on startup.
- Added stage-gated player manifestations to relic item descriptions: Dormant at acquisition, Awakened at 300, Exalted at 750, and Final Form at 1000 Affinity. GM-only origin and hidden sorrow remain excluded, and existing generated item descriptions refresh automatically.

## v1.1.5

- Added Final Form at exactly 1000 Affinity for all twelve relics.
- Increased every Universal Relic Bonus from Exalted `+3` to Final Form `+4`, covering AC, saving throws, spell save DC, spell attacks, weapon attacks, and weapon damage.
- Kept the 750–999 Exalted tier at `+3`; the new bonus cannot unlock early.
- Added automatic migration for existing 1000-Affinity item copies and a Final Form +4 release audit.

## v1.1.4

- Made Playtest Lab capture the exact campaign relic state before switching test actors to Exalted / 1000 Affinity.
- Made Clean Test Lab restore that snapshot instead of resetting every campaign relic to Dormant / 0.
- Resynchronized real world and actor relic copies to their restored stages after Playtest Lab cleanup.
- Forced each new lab run to refresh its backup so an interrupted older test cannot restore stale world data.

## v1.1.3

- Changed stage and inventory rebuilds to create and validate a replacement before deleting the original item.
- Added rollback protection when replacement validation or original-item deletion fails, preventing rebuild-related item loss.
- Expanded Stage Sync Safety and Release Check to reject unsafe rebuild ordering, invalid activity ids, missing activities, and premature true-name disclosure.
- Made relic-copy discovery use stable relic flags as well as display names, preserving stage sync after user-facing item renames.
- Restored the documented `.itchignore` packaging file.

## v1.1.2

- Sealed every relic's true name in generated item descriptions until its Signature unlock reaches 1000 Affinity.
- Reworded pre-1000 mood descriptions that exposed eleven relic true names as early as 300 Affinity.
- Added a safe, non-destructive ready-time repair that updates only leaked descriptions on existing world and actor item copies.
- Added a true-name sealing audit for all Dormant, Awakened, and Exalted pre-Signature descriptions.

## v1.1.1

- Refusing relics now suppress their passive Active Effect bonuses in addition to blocking attunement.
- Blocked all dnd5e Activity, GM Dashboard quick-action, chat-card helper, macro-helper, and Fey Step use while a relic refuses attunement.
- Refusing relics are normalized to an unattuned, attunement-required state across existing copies, new copies, and stage rebuilds; allowing attunement restores the stage's normal rule.

## v1.1.0

- Added a per-relic, GM-only **Relic Refuses Attunement** toggle to the Relics GM Dashboard.
- Refusing relics immediately clear existing attunement and reject all standard `system.attuned: true` updates, including inventory context-menu and macro attempts.
- Protected attunement consent from non-GM changes and normalized refusing relics when copied or created.
- Preserved the refusal flag and unattuned state across stage rebuilds.
- Added `FirstRelics.setRelicAttunementRefusal()`, `FirstRelics.setAttunementRefusal()`, `FirstRelics.refuseAttunement()`, and `FirstRelics.allowAttunement()` macro helpers.

## v1.0.1

- Renamed `Cloak of Verdant Paths` to `Cloak of Fey Paths` to avoid a player-name conflict.
- Preserved the internal `cloak_feywilds` id and legacy name matching for existing worlds.
- Added a safe ready-time rename for existing world and actor item copies that still use either former public name.

## v1.0.0

- Promoted the module from release candidate to stable release.
- Updated manifest, README, changelog, dashboard copy, and console banner to the shared `1.0.0` version.
- Renamed the dashboard action copy to Release Check and changed successful readiness output to `RELEASE READY`.
- Added `await FirstRelics.runReleaseCheck()` while keeping `await FirstRelics.runReleaseCandidateCheck()` as a compatibility alias.
- Added a new AI-assisted `art/icons/v1/` item icon set for all 12 relics and pointed relic data at the new assets.
- Prepared the public Patreon/itch.io package surface with buyer-facing README content, license terms, `.itchignore`, stable relic metadata, and updated icon source notes.
- Renamed public relic display names from `Cloak of Feywilds` to `Cloak of Verdant Paths` and from `Cloak of Shadowfell` to `Cloak of the Umbral Veil`; internal IDs and legacy item-name fallbacks are preserved for existing worlds.

## v0.25.0

- Promoted the module to release candidate status.
- Added Release Candidate Check to verify Playtest Health, manifest version, Foundry compatibility metadata, dnd5e system declaration, module entrypoints, README/CHANGELOG version text, and public API exports.
- Exposed the check as `await FirstRelics.runReleaseCandidateCheck()` and added it to the GM dashboard Audits section.
- Switched the console load banner to use the shared module version constant.

## v0.24.2

- Added an in-dashboard QA result panel to the GM Control Panel so audit actions show readiness status and issue counts without relying only on console tables.
- Control Panel actions now summarize returned audit data, including activities, relics, checks, native/module/manual counts, cleaned relics, and issues.
- Playtest Health Check now includes Relic Cleanup Audit, so dashboard readiness covers diagnostics, QA matrix, runtime coverage, relic text cleanup, and Exalted Test Lab state.

## v0.24.1

- Cleaned up the eight newer relics with relic-specific roleplay guidance, mood text, active power descriptions, avatar text, signature text, and lore.
- Removed generic placeholder language such as quiet relic appearances, unknown-origin rumors, generic First Age sorrow, short `BA` active summaries, and new-relic playtest notes.
- Marked relic cleanup coverage in each relic checklist.
- Added `await FirstRelics.auditRelicCleanup()` and a GM dashboard Relic Cleanup Audit button to catch future placeholder regressions.

## v0.24.0

- Added Playtest Health Check to run diagnostics, 12 Relic QA Matrix, Runtime Coverage Audit, and Exalted Test Lab audit from one dashboard action.
- Exposed the combined check as `await FirstRelics.runPlaytestHealthCheck()`.
- Tightened Test Lab audit expectations so Exalted / 1000 affinity lab relics must have Signature unlocked and all six generated activities.
- Added a README playtest checklist for rebuild, lab creation, combined audit, and selected relic quick action verification.

## v0.23.19

- Added Runtime Coverage Audit for all 72 generated relic powers.
- The audit compares ability definitions, generated dnd5e activity data, automation metadata, and runtime helper specs.
- It reports activation, target, range, charge, save, damage, healing, coverage kind, runtime note, and per-row issues.
- Exposed the audit as `await FirstRelics.auditRuntimeCoverage()` and added it to the GM dashboard Audits section.

## v0.23.18

- Polished ability helper chat cards so manual-only powers show a clear `Manual Reminder` status instead of a generic helper message.
- Added escaped, structured helper card content for module helper, save resolver, and manual reminder outcomes.
- QA Matrix rows now include `coverageKind` and `manualNote` so manual reminders can be filtered separately from native, module, and silent metadata coverage.

## v0.23.17

- Added explicit helper reminder chat cards for manual-only relic powers such as Moment of Clarity, Threads of Fate, Refuse the Fall, Hold the World, Patron's Glance, Pay the Difference, Rally, March of Kings, Iron Soul, and Verdant Bloom.
- QA Matrix now separates `manualReminder` from truly silent `manualOnly` coverage.

## v0.23.16

- Fixed the relic item description stage bar so the current stage is checked too.
- Exalted relics now show Dormant, Awakened, and Exalted as checked in the item UI.

## v0.23.15

- Fixed Test Lab actor relic preparation so cloned actor items always rebuild activities and item effects from the requested stage/signature state.
- Exalted / 1000 affinity Playtest Lab actors should now show all six relic powers instead of only dormant active1/active2 powers.

## v0.23.14

- Detailed Activity Audit now reports current item stage/signature coverage before listing individual activities.
- Added expected vs actual activity counts per relic item so dormant world items, exalted test items, and full QA Matrix coverage are easier to distinguish.

## v0.23.13

- Refined QA Matrix runtime coverage labels so native damage, native healing, and native save activities are reported as native coverage instead of manual-only metadata.
- Added summary counts for native-covered, module-covered, and manual-only powers.

## v0.23.12

- Added a 12 Relic QA Matrix audit to the GM dashboard Audits section.
- The QA matrix checks all 72 generated powers at Exalted / Signature-ready state and reports activity type, target, range, save, damage, healing, effect references, and runtime coverage.
- Exposed the audit as `await FirstRelics.auditRelicQAMatrix()`.

## v0.23.11

- Centered the icon, title, and detail text inside GM dashboard Control Panel action cards.
- Kept the World Setup, Test Lab, Audits, and Selected Relic groups on the streamlined dashboard layout.

## v0.23.10

- Removed Cloak Shortcuts and Legacy Template Tools from the GM dashboard Control Panel.
- Rebuilt Control Panel around four sections: World Setup, Test Lab, Audits, and Selected Relic.
- Added dashboard layout cleanup for tab alignment, summary cards, affinity delta buttons, panel spacing, and control button grids.
- Preserved legacy/template functions as console helpers; they are just no longer shown in the dashboard.

## v0.23.9

- Removed Dreams, Memories, Chronicle, and Progression sections from the GM Affinity Dashboard UI.
- Preserved dream, memory, and progression console helpers for non-dashboard use.
- Added Control Panel V2 with clearer action groups and more descriptive button labels.
- Added Control Panel actions for creating missing world items, rebuilding existing relic copies, native activity audit, detailed activity audit, inventory sync audit, and stage sync safety audit.
- Guarded dashboard save logic so hidden requirements are not cleared when the Progression UI is absent.

## v0.23.8

- Updated native audit coverage to derive expectations from the full 12-relic activity definitions.
- Added native item-card marker effect support for Arrow of the First Hunt.
- Fixed mixed damage/teleport activities such as One Step Behind so they keep creature targeting for the damage roll while retaining teleport metadata.
- Tightened native audit checks for healing, empty save damage containers, and item-level effect references.

## v0.23.7

- Reworked relic activity effects to use the native dnd5e item/activity model.
- Item-level ActiveEffects are now generated with stable IDs, and activities reference those IDs through `activity.effects`.
- Save-based condition effects are attached with `onSave: false`, so the native save activity treats them as failed-save effects instead of always-on effects.
- Suppressed the extra module resolver/helper card when a dnd5e chat card already contains the native effect tray.
- Expanded the native audit to verify that every activity effect reference exists on the item.
- Existing world/actor relic item copies should be rebuilt once with `await FirstRelics.syncAllInventoryStages()`.

## v0.23.6

- Updated module manifest, README, and console load banner to v0.23.6.
- Preserved v0.23.5 no sheet pop-up safeguards.
- Preserved v0.23.4 safe Foundry-style save resolver behavior.

## v0.23.5

- Fixed Test Lab / generated actor creation opening character sheets on the main screen.
- Fixed relic stage rebuild refresh logic so it only refreshes actor/item sheets that are already open.
- Added `renderSheet: false` / `render: false` safeguards to Test Lab actor/item creation and relic rebuild paths.
- Preserved v0.23.4 safe Foundry-style save resolver behavior.

## v0.23.4

- Disabled automatic failed-save condition application from guessed Midi-QOL workflow data.
- Save-based conditions now require the GM resolver button after the normal save roll is visible.
- Updated resolver card copy to make the order clearer: roll save first, target failed creatures, then apply.
- Preserved v0.23.x save resolver, Briar Snare rename, stage gates, quick actions, and broad effect automation.

## v0.23.3

- Added native-like delayed save resolver behavior.
- Save-based conditions now wait for the normal dnd5e/Midi save result before applying.
- Failed saves receive the configured condition automatically when the workflow result is readable.
- If the workflow result cannot be read, a manual GM resolver card appears as a fallback.
- This keeps the safety of v0.23.2 while reducing manual clicks when Foundry/Midi exposes reliable save data.

## v0.23.2

### Fixed

- Disabled automatic save-condition application from Midi-QOL workflow hooks.
- Save-based relic abilities now require GM confirmation from the resolver card before applying conditions.
- Updated resolver card wording so it is clear that the GM should wait for save results, target failed creatures, then apply the condition.
- Prevents Draconic Roar, Briar Snare, Chain of Binding, Verse of Silence, and The First Song from applying their conditions before save success/failure is known.

### Notes

- The tooltip error shown while hovering dnd5e roll/chat UI appears to come from Foundry/dnd5e tooltip handling, not The First Relics. This version focuses on the incorrect auto-condition behavior.

## v0.23.1

- Fixed startup-blocking `Identifier 'TFREscapeHtml' has already been declared` syntax error.
- Consolidated HTML escaping into a single helper.
- No gameplay changes from v0.23.0; Manual Save Resolver and Briar Snare rename are retained.

## v0.23.0

- Renamed Cloak of Verdant Paths ability **Verdant Snare** to **Briar Snare** to avoid a player-name conflict.
- Save-based condition helpers no longer apply conditions immediately by default.
- Added a manual save resolver chat card with **Apply to Targeted** and **No Effect / Clear** buttons.
- Midi-QOL failed-save reading is still supported; if it succeeds, the condition is applied only to failed save targets.
- If Midi-QOL cannot expose failed saves, the pending resolver remains active so the GM can target failed creatures and apply the condition manually.
- Affected examples: Briar Snare, Chain of Binding, Draconic Roar, Verse of Silence, The First Song.

## v0.22.9

- Added save-aware condition automation foundation for sheet/chat-card relic uses.
- Added pending save helper queue and Midi-QOL workflow listeners.
- Failed save targets can now receive conditions automatically when workflow data is readable.
- If save results are not readable, the helper posts a manual-resolution reminder instead of applying a possibly wrong condition.
- Expanded `FirstRelics.auditAllRelicEffects()` with save and save-aware columns.
- Added `FirstRelics.auditSaveAwarePending()` for debugging queued save helpers.

## v0.22.8

### Fixed
- Quieted harmless stale ActiveEffect cleanup races such as `ActiveEffect ... does not exist` when Foundry/DAE/dnd5e already removed a timed effect before The First Relics cleanup hook ran.
- Reworked timed-effect expiry to re-resolve the actor/effect before deleting, then skip missing effects silently.
- Routed helper effect replacement and condition cleanup through a safe delete helper.

### Added
- Added **Selected Relic Quick Actions** to the GM Dashboard Control Panel.
- Added generic buttons for Active 1, Active 2, Active 3, Active 4, Avatar, and Signature on the relic selected in the dashboard dropdown.
- Added `FirstRelics.useSelectedRelicAbility(relicId, slot, options)` for direct testing.
- Added an **Audit All Relic Effects** Control Panel button.

### Notes
- Dashboard selected-relic quick actions enforce the same stage locks and charge spending as normal item use.
- Targeted helper abilities still need a targeted token. Save-success cleanup remains GM-resolved for now.

## v0.22.7

### Fixed
- Fixed Umbral Veil **Fade Away** applying Invisible without a reliable expiry.
- Timed relic conditions now create explicit Active Effects with duration metadata instead of using native indefinite `toggleStatusEffect` entries.
- Added a small combat-turn expiry hook: Fade Away cleans itself up when combat advances from the turn on which it was applied.
- Added `startTime`, combat id, start round, and start turn metadata to timed condition helpers.

## v0.22.6

### Fixed
- Fixed Cloak of the Umbral Veil activity cards not triggering runtime helpers when dnd5e rendered compact cards without the activity name.
- Added badge-based activity inference for relic chat cards, e.g. REACTION + SELF => Fade Away and BONUS ACTION + 30 FT + SPACE => Shadow Step.
- Fixed self-condition helpers so they apply to the relic bearer even when another token is currently targeted.
- Added actor fallback resolution for item chat cards with missing speaker actor data.

### Added
- Added `FirstRelics.shadowStep()` and `FirstRelics.fadeAway()` console helpers for direct Umbral Veil testing.

## v0.22.5

### Added
- Added broad runtime helpers for supported effects across all 12 relics.
- Added generic chat-card automation for non-Cloak relic activities.
- Added status helpers for restrained, frightened, blinded, invisible, silenced, charmed, prone, and cleanup effects where applicable.
- Added self/target Active Effect helpers for movement, AC, damage bonuses, resistances, flight, hover, truesight-style senses, temp HP, and reminder flags where safe.
- Added Umbral Veil teleport helper support for Shadow Step and One Step Behind.
- Added `FirstRelics.useRelicAbility(actorOrId, relicId, slot, options)` and `FirstRelics.auditAllRelicEffects()`.

### Notes
- Save success/failure is not yet read directly from Midi-QOL workflows. When a target succeeds a save, remove the helper condition manually.
- Complex aura, resurrection, forced reroll, area darkness, and multi-ally effects still require GM resolution.

## v0.22.4

- Added post-rebuild actor/item sheet refresh to reduce stale character-sheet activity lists after affinity stage changes.
- Rebuilt embedded relic items now try to reuse the previous embedded item id before falling back to a fresh id.
- Added `FirstRelics.refreshActorAndItemSheets`, `FirstRelics.applyVerdantSnare`, and `FirstRelics.applyRestrainedCondition`.
- Added chat-card automation for Cloak helper abilities beyond Fey Step. Sheet uses now call the same helper path as Control Panel uses without double-spending charges.
- Updated Verdant Snare from a text-only reminder into a real Restrained helper on the currently targeted creature. Remove the condition manually if the target succeeds its save.
- Renamed the Control Panel button from “Verdant Snare Note” to “Verdant Snare”.

## v0.22.3

- Fixes affinity-stage upgrades failing with `Cannot read properties of undefined (reading 'cachedSpell')`.
- Rebuilds relic item documents with clean dnd5e activity data during stage sync instead of mutating stale activity collections in place.
- Avoids `setFlag` pre-updates on stale relic items before rebuild, because even flag-only updates can trigger dnd5e activity preparation errors.
- Preserves equipped/attuned state, quantity, weight, sort order, ownership, and spent charges where possible during rebuild.
- Keeps the v0.22.2 hard stage gate behavior: Dormant only exposes active1/active2; Awakened, Exalted, and Signature powers unlock at their proper thresholds.

## v0.22.1

- Fixed stage gating for relic activities. Dormant relics now only expose their Dormant powers in the dnd5e activity picker.
- Awakened powers unlock at Awakened stage; Avatar unlocks at Exalted stage.
- Signature abilities now require the Signature unlock / 1000 affinity instead of appearing merely because the relic is Exalted.
- Cloak Quick Actions now enforce the same stage locks before spending charges or creating chat/effects.
- Added clearer Control Panel note for locked stage abilities.

## v0.22.0

- Added **Cloak Quick Actions** to the GM Control Panel.
- Added Control Panel buttons for Fey Step, Arrow Mark Target, Nature's Pursuit, Verdant Snare Note, Avatar, Signature, and Cloak automation audit.
- Added `FirstRelics.useCloakAbility(actorOrId, abilityId, options)`.
- Added `FirstRelics.auditCloakAutomation()`.
- Updated Cloak quick actions so non-Fey Step uses write to the relic timeline.
- Updated `TFRUseCloakAbility("feyStep")` to call the working 60 ft Fey Step picker instead of posting an old manual movement note.
- Kept the stable snap teleport behavior; no forced particle animation added in this version.

## v0.21.9

- Added Fey Step duplicate-prompt protection for chat-card automation.
- Added per-token Fey Step in-flight locking so repeated chat hooks cannot open multiple destination pickers.
- Fixed Fey Step result metadata so sheet-triggered uses report `chargesSpent: 0` when dnd5e already consumed the resource.
- Dashboard now remembers the last opened tab while switching relics or reopening during the same session.
- Control Panel now shows a small status line and temporarily disables all action buttons while an action is running.
- Added internal teleport-animation hints to Fey Step activity data so external animation modules are less likely to fight the built-in snap/fade teleport flow.

## v0.21.8

- Fixed Fey Step movement appearing as a normal walking animation.
- Added `TFRMoveTokenAsTeleport()` to update token position with zero-duration/no-animation options.
- Fey Step now fully hides the token during the position update, then fades it back in at the destination.

## v0.21.7

### Added
- Added Fey Step chat-card automation: using Cloak of Verdant Paths / Fey Step from the actor sheet now asks the GM for a destination with the 60 ft range picker and moves the source/selected token.

### Fixed
- Avoids double-spending charges when the dnd5e item card already consumed the relic resource.
- Playtest Lab actor relics are now cloned as equipped/attuned so dnd5e chat cards do not show misleading NOT EQUIPPED warnings during tests.
- Updated the console load message to v0.21.7.

### Notes
- GM Dashboard > Control Panel > Fey Step remains the most direct fallback path.
- Actor-sheet item use now bridges into the same teleport automation after the dnd5e card is created.

## v0.21.6

### Fixed
- Fixed GM Dashboard / Control Panel **Create Playtest Lab** and reset flows failing with `ReferenceError: TFRCreateAll is not defined`.
- Added a shared internal `TFRCreateAll()` wrapper and routed `FirstRelics.createAll()` through it.

### Notes
- This is a hotfix on top of v0.21.5.
- Dashboard Control Panel and Fey Step range picker changes are preserved.

## v0.21.5

### Added
- Added a **Control Panel** tab back into the GM Affinity Dashboard.
- Control Panel buttons can now run from the dashboard without using F12.

### Fixed
- Fey Step now uses the visible range picker instead of the plain canvas picker.
- Fey Step shows the configured range ring before destination selection.
- Fey Step now plays the simple fade teleport visual around token movement.
- Range ring drawing now supports both legacy PIXI Graphics and newer PIXI Graphics APIs.

### Notes
- Open the dashboard from the scene toolbar gem button or with `await FirstRelics.openDashboard()`.
- Select the **Control Panel** tab, select a Cloak of Verdant Paths token, then click **Fey Step**.

## v0.21.4

### Fixed
- Fixed `Unexpected token ')'` module load failure.
- Removed risky dashboard embed fragment.

### Notes
- Use the standalone GM Control Panel for now:
```js
await FirstRelics.openControlPanel()
```
- Dashboard embedding will be reintroduced later with a cleaner refactor.

## v0.21.3

### Fixed
- Fixed duplicate `TFRSelectedToken` declaration breaking module load.
- Deduplicated Fey Step helper functions.

### Added
- GM Control Panel is now embedded inside the GM Dashboard.
- F12 is no longer needed for normal testing controls.

### Test
- Open GM Dashboard.
- Use the embedded GM Control Panel.
- Select a Cloak token and click Fey Step.

## v0.21.2

### Fixed
- Fey Step now has a reliable fallback automation path.
- Adds visible 60 ft range circle.
- Adds click-to-target teleport.
- Adds simple fade teleport animation.
- Moves the token directly.
- Consumes Cloak of Verdant Paths relic charge.
- Logs timeline.

### Notes
- Foundry/dnd5e Misty Step template alone does not guarantee token teleport in all module setups.
- This fallback makes Fey Step usable regardless of Automated Animations or Midi-QOL behavior.

## v0.21.1

### Fixed
- `deleteAll()` now removes actor-embedded generated feature items:
  - spellbook feature items
  - resolved template items
  - item-template feature clones
- Fixes generated `Fey Step` remaining on actors after cleanup.

### Added
```js
await FirstRelics.deleteFeatureItems()
await FirstRelics.auditGeneratedFeatureItems()
```

### Notes
- Use `deleteFeatureItems()` to remove generated spellbook/feature/template items without deleting relic/world data.

## v0.21.0

### Added
- Added Spellbook Feature Architecture.
- Added real dnd5e spell item generation from official templates.
- First spellbook feature:
  - Misty Step → Fey Step
- Added commands:
```js
await FirstRelics.createSpellbookFeatures()
await FirstRelics.auditSpellbookFeatures()
```
- Added control panel buttons:
  - Create Spellbook Features
  - Audit Spellbook Features

### Changed
- Preferred path is now actor spellbook feature items instead of relic-embedded activities.

## v0.20.0

### Added
- Added Template Resolver Architecture.
- Added resolver commands:
```js
await FirstRelics.resolveTemplate("Misty Step")
await FirstRelics.createResolvedTemplateItems()
await FirstRelics.auditResolvedTemplateItems()
```
- Added control panel buttons:
  - Create Resolved Templates
  - Audit Resolved Templates

### Changed
- New approach preserves original system template identity for automation modules.
- Fey Step now resolves from Misty Step while preserving `sourceName: "Misty Step"` metadata.

### Notes
- This is the start of the resolver architecture.
- The old feature item clone system remains for comparison but is no longer the preferred path.

## v0.19.0

### Added
- Started Item Template Architecture.
- Added complete system item cloning for relic feature items.
- First feature item:
  - Misty Step → Fey Step
- Added commands:
```js
await FirstRelics.createFeatureItems()
await FirstRelics.auditFeatureItems()
```
- Added GM Control Panel buttons:
  - Create Feature Items
  - Audit Feature Items

### Changed
- New architecture focuses on cloning whole Foundry/dnd5e items instead of cloning only activities.
- This should allow Midi-QOL, Automated Animations, Sequencer, and other modules to see real item usage.

### Notes
- v0.19.0 only creates Fey Step as a separate feature item.
- Existing relic item activities are preserved for now.

## v0.18.0

### Added
- Added System Template Clone Engine.
- Added first system-template clone:
  - Misty Step → Fey Step
- Added commands:
```js
await FirstRelics.applySystemTemplates()
await FirstRelics.auditSystemTemplates()
```
- Added GM Control Panel buttons:
  - Apply System Templates
  - Audit System Templates

### Changed
- Direction changed from custom fake automation to cloning Foundry/dnd5e system behavior where possible.

### Notes
- v0.18.0 starts with Fey Step only.
- Future passes will map damage, save, heal, reaction, and buff abilities to system templates.

## v0.17.9

### Fixed
- Restored missing `TFRPickCanvasPoint`.
- Fixed GM Control Panel `Fey Step` button failing with:

```text
ReferenceError: TFRPickCanvasPoint is not defined
```

### Test
1. Open the control panel.
2. Select a token with Cloak of Verdant Paths.
3. Click `Fey Step`.
4. Click a destination within 60 ft.

## v0.17.8

### Fixed
- Fixed module load failure caused by a broken duplicate Fey Step function fragment.
- Restored `FirstRelics` initialization.

### Test
```js
await FirstRelics.openControlPanel()
```

## v0.17.7

### Fixed
- Fixed v0.17.6 module load failure caused by a dashboard patch syntax error.

### Added
- Added safe standalone GM Control Panel:

```js
await FirstRelics.openControlPanel()
```

### Notes
- This version does not patch the existing dashboard markup.
- The control panel is standalone to avoid breaking module initialization.

## v0.17.5

### Fixed
- Template audit passing no longer implies teleport behavior.
- Fey Step now has a real click-to-teleport automation helper.

### Added
- `FirstRelics.feyStep()` opens a canvas click picker.
- Esc cancels the teleport.
- Range, charge, token movement, and timeline logging are handled.

### Usage
```js
await FirstRelics.feyStep()
```

## v0.17.4

### Added
- Added Activity Template Engine.
- Added template families:
  - Teleport
  - Damage
  - Save
  - Heal
  - Buff
  - Utility
- Added template metadata flags to generated activities.
- Added command:

```js
await FirstRelics.auditActivityTemplates()
```

### Changed
- Teleport abilities are now classified through the template layer instead of one-off handling.

## v0.17.3

### Changed
- Fey Step now uses a Misty Step-like teleport activity template.
- Shadow Step and One Step Behind are marked for the same teleport template family.
- Teleport activity metadata now includes:
  - `teleport: true`
  - `teleportTemplate: "mistyStep"`
  - `teleportRange`

### Notes
- Coordinate-based `FirstRelics.feyStep({ x, y })` remains available for controlled testing.
- UI crosshair/target picking will be added in a later pass.

## v0.17.2

### Added
- Added first real ability automation helper:
  - `FirstRelics.feyStep({ x, y })`
- Fey Step supports selected token validation, Cloak validation, 60 ft range validation, charge consumption, token teleport, and timeline logging.

### Notes
- This is coordinate-based for now. UI target picking will come later.

## v0.17.1

### Added
- Added Ability Automation Engine skeleton.
- Added shared automation metadata reader.
- Added dry-run execution path.
- Added timeline logging for automation dry-runs.
- Added commands:

```js
await FirstRelics.auditAutomationEngine()
await FirstRelics.testAutomationEngine("cloak_feywilds", "active1")
```

### Notes
- This version does not yet apply real effects or movement.
- It prepares the shared execution layer for Cloak of Verdant Paths automation.

## v0.17.0

### Added
- Started Roadmap Phase 2: Ability Automation.
- Added `CHANGELOG.md`.
- Added Sprint 1 focus audit for:
  - Cloak of Verdant Paths
  - Mantle of the First Seer
- Added console command:

```js
await FirstRelics.auditSprint1()
```

### Changed
- Development direction is now sprint-based.
- Sprint 1 focuses only on the first two relics and their 12 activities.

### Current Sprint 1 Targets
- Cloak of Verdant Paths
  - Fey Step
  - Arrow of the First Hunt
  - Nature's Pursuit
  - Verdant Snare
  - Avatar of The Hunt
  - Signature of The Hunt
- Mantle of the First Seer
  - Echo of Tomorrow
  - Moment of Clarity
  - Threads of Fate
  - Spell Insight
  - Avatar of Understanding
  - Signature of Understanding

## v0.16.1

### Changed
- Updated module author to `yolgonis`.

## v0.16.0

### Added
- Data-driven Activity Engine Rewrite.
- Centralized activity definitions for all 72 relic activities.

## v0.15.x

### Added
- Test Lab.
- Playtest Lab.
- Diagnostics.
- Detailed activity audit tools.
- Test Lab reset and restore tools.
