# The First Relics v1.0.5

Twelve sentient legendary relics for Foundry VTT and the dnd5e system, one for each class. A relic watches what its bearer does, grows from a dull heirloom into a Final Form over a campaign, and tells the bearer what it thinks along the way.

![The four forms of a relic](docs/screenshots/forms.webp)

- **A relic for every class**: Barbarian, Bard, Cleric, Druid, Fighter, Monk, Paladin, Ranger, Rogue, Sorcerer, Warlock and Wizard. A relic only works for a bearer of its class. Relics for other classes can be added by add-on modules; [The First Relics: Expanded Classes](https://github.com/Yolgonis/the-first-relics-expanded) adds an Artificer, a Monster Hunter and a Necromancer relic.
- **Affinity**: each relic has its own list of deeds it approves of and deeds it condemns. The GM awards them, and the relic's Affinity moves between 0 and 1000.
- **Four forms**: Dormant, Awakened at 300 Affinity, Exalted at 750, and a Final Form at 1000 once the relic's hidden requirements are met. Each form brings a larger bonus, more charges, new abilities and new item art.
- **A personality**: moods, dreams, memories, a voice, a hidden sorrow and a true name the bearer has to earn.
- **Automation where it is safe**: bonuses, charges, damage, saves and most triggered passives are handled for you; anything that needs a ruling stays with the GM. See [what is automated](docs/AUTOMATION.md).

## Requirements

- Foundry Virtual Tabletop 14.
- The dnd5e system, 6.0.0 or later.
- Nothing else. Three modules are optional:

| Optional module | What it adds |
|---|---|
| Midi-QOL with DAE | The Cloak of the Umbral Veil's first-attack advantage each combat. Everything else works without them. |
| Aura Effects | Ally auras (for example the Vestments of the First Saint's Gentle Light). Without it those passives are read aloud by the GM. |

## Install

In Foundry, open **Add-on Modules → Install Module** and paste this into **Manifest URL**:

```
https://github.com/Yolgonis/the-first-relics/releases/latest/download/module.json
```

Then enable **The First Relics** in your world under **Manage Modules**.

## Quickstart: your first relic in five minutes

1. **Create the relics.** As GM, click the gem tool in the Token controls to open the Affinity Dashboard, go to **Control Panel** and choose **Create Missing World Items**. Twelve relic items and a lore journal for the GM appear in the sidebar; every relic starts Dormant.
2. **Give one to a character.** Drag the relic of the character's class onto their sheet. The player equips it and attunes to it. A character of another class cannot attune (a GM can override this).
3. **Play.** The Dormant relic already gives +1 to AC, saving throws, attack rolls, weapon damage and spell save DC, three charges a day, two passives and two abilities on the item sheet.
4. **Award Affinity when the bearer earns it.** Select the character's token and press **Alt+R**. Type a few letters to find the deed, click it, done.

![Quick Affinity Award](docs/screenshots/quick-award.webp)

5. **Let the player look.** The player opens the **Relic Journal** from the relic's item sheet and sees how the relic regards them, with the deeds it remembers.

## An example: from Dormant to Awakened

Tavi, a Fighter, carries the Aegis of the Dawn at 255 Affinity.

- She steps between a goblin and a stable boy. The GM presses Alt+R and clicks *Protected someone weaker* (+20). The Aegis is at 275.
- She runs from the wight in the crypt. *Fled from fear* (−15). Down to 260, and the journal now shows that the relic did not approve.
- She drags a dying companion out of the fire. *Saved an ally from death* (+25), 285.
- When the next award would take the Aegis to 300, the GM is asked first:

![Form change confirmation](docs/screenshots/form-change.webp)

- On **Yes** the Aegis awakens: the bonus becomes +2, it holds six charges, two new abilities appear on the item, a third passive switches on and the item art changes. Equipped, attuned and spent charges are kept.
- That night the GM sends the relic's first dream from the dashboard. It appears in chat and stays in Tavi's journal:

![The bearer's journal](docs/screenshots/journal.webp)

## The GM's tools

**Affinity Dashboard** (gem tool in the Token controls). Everything about one relic: Affinity and form, personality, affinity events, hidden requirements, dreams, memories, timeline, and whether the relic refuses attunement. **Bearer's Journal** shows the player's view of the selected relic.

![Affinity Dashboard](docs/screenshots/dashboard.webp)

**Quick Affinity Award** (Alt+R, or the bolt tool). Opens on the selected token's relic. Besides the event list it takes a custom amount with a note.

- **Undo last change** takes back the newest Affinity change; pressing it again puts the change back.
- **Show this deed in the bearer's journal** and **The relic whispers a line to its bearer** can be switched per award. A relic that has just spoken stays quiet for a while (10 minutes by default).
- **Session summary** lists what changed in the last 12 hours for every relic and can be whispered to the GM chat.

**Form changes are confirmed.** Whenever an Affinity change would move a relic to another form, up or down, the GM sees what will change and can decline.

**The Final Form has two keys.** A relic at 1000 Affinity stays Exalted until every hidden requirement on the dashboard's **Secrets** tab is ticked. Completing the last one unlocks the Final Form: +5, fifteen charges, the Signature ability and the true name.

**A relic can refuse its bearer.** Tick **Relic Refuses Attunement** on the dashboard and the relic drops its attunement, suppresses its bonuses and locks its abilities until you untick it.

## What players see

- The relic's **item sheet**: its description reveals more as the relic grows, the abilities of its current form, and its art.
- The **Relic Journal** (button on the item sheet, or the book tool in the Token controls): form, mood, a line in the relic's voice, dreams received, memories shared, and deeds the relic approved or did not approve.

The journal never shows hidden requirements, GM notes, the lore's origin and hidden sorrow, dreams not yet sent, memories not yet unlocked or manual Affinity edits, and the true name stays `???` until the Final Form. Three world settings control it: whether players have a journal, whether deeds are listed, and whether exact Affinity numbers are shown (off by default).

One limit to know: relic progress is world data and the relic texts ship with the module, so a player who goes looking in the browser console can read them. The journal controls what the interface shows.

## Backups and upgrading

- **Before upgrading**, use **Export Relic Progress** in the GM Control Panel. It saves every relic's Affinity, timeline, requirements, dreams and memories as a JSON file. `await FirstRelics.importProgress(text)` reads it back.
- The module also keeps the last 30 progress entries replaced by an Affinity change: `FirstRelics.listProgressBackups()` and `await FirstRelics.restoreProgressBackup(0)`.
- **After upgrading the module**, open the world as GM. Existing relic items are brought up to date on load (art, effects, attunement requirement); nothing needs to be rebuilt by hand.
- **After upgrading Foundry or dnd5e**, the module checks on load that the system still has every field it relies on and warns the GM if not. For a full check run the **Compatibility Smoke Test** from the GM Control Panel: it exercises every triggered passive and avatar damage rider on temporary characters and reports what passed, failed or needs a manual look. It deletes everything it created and leaves campaign characters, relic progress and the world clock alone. Run it between sessions.

![Compatibility Smoke Test](docs/screenshots/smoke-test.webp)

## Known limits

- **Relic progress belongs to the relic, not the bearer.** Each relic exists once in the world; if two characters carry copies, they share one Affinity.
- **Some abilities are reminders.** Abilities that depend on a ruling (rerolling another creature's roll, free uses of class features, choosing targets) spend their charges and post what to do; see [the automation page](docs/AUTOMATION.md) for each one.
- **Outside combat there are no turns**, so "once per turn" bonuses are added to every qualifying roll.
- **Two triggered passives are not covered by the smoke test** because they need a GM choice or tokens on a scene: Banner of Order and Endless Spring.
- **With several GMs connected**, relic progress is written by one of them (the active GM); the others' changes are sent there. If that GM's browser tab is frozen, a change from another GM reports an error after 30 seconds and is not applied, also not later when the tab wakes up.
- **English only** for now.

## For add-on authors

Another module can add relics by importing `/modules/the-first-relics/src/extension-api.js` and calling `TFRRegisterRelic({ data, definition })` while its script loads. `data` has the shape of an entry in `data/relics.json`, `definition` the shape of a file in `src/relics/`. The same file exports the tables an add-on can extend (class spell damage passives, combat-start passives, smoke-test scenarios). [Expanded Classes](https://github.com/Yolgonis/the-first-relics-expanded) is a complete example.

## For macros

These names are the supported API. They keep working across 1.x versions; changes to them are listed in the changelog.

```js
// Windows
FirstRelics.openDashboard()                          // GM dashboard
FirstRelics.openControlPanel()                       // GM control panel
FirstRelics.openJournal(relicId)                     // bearer's journal (GM: any relic)
FirstRelics.quickAward()                             // quick award window
FirstRelics.sessionSummary(12)                       // what changed in the last 12 hours

// Relic progress
await FirstRelics.loadRelics()                       // every relic, add-on relics included
await FirstRelics.getRelicState(relicId)
await FirstRelics.setRelicAffinity(relicId, value, reason, { confirm: false })
await FirstRelics.adjustRelicAffinity(relicId, delta, reason)
await FirstRelics.applyAffinityEvent(relicId, eventId, note)
await FirstRelics.award(relicId, { eventId })        // or { delta, note }; honours the quick-award settings
await FirstRelics.undoLastAward()
await FirstRelics.setRequirement(relicId, requirementId, true, note)
await FirstRelics.unlockMemory(relicId, memoryId, note)
await FirstRelics.sendDream(relicId, dreamId, actorName)
await FirstRelics.addTimeline(relicId, type, label, note)
await FirstRelics.speak(relicId, delta)              // whisper a line from the relic to its bearer

// World content
await FirstRelics.createAll()                        // missing world items and the lore journal
await FirstRelics.createRelics()
await FirstRelics.createJournal()
await FirstRelics.syncStageImages()

// Backups
FirstRelics.exportProgress()
await FirstRelics.importProgress(jsonOrObject)
FirstRelics.listProgressBackups()
await FirstRelics.restoreProgressBackup(0)

// Abilities and attunement
await FirstRelics.useRelicAbility(actorOrId, relicId, "active1")
await FirstRelics.useSelectedRelicAbility(relicId, "active1")
FirstRelics.passiveStatus(actorOrId)
await FirstRelics.refuseAttunement(itemOrUuid)
await FirstRelics.allowAttunement(itemOrUuid)

// Checks
await FirstRelics.runDiagnostics()
await FirstRelics.runSmokeTest()
FirstRelics.checkCompatibility()
FirstRelics.version
```

Audits, one-off migrations and maintenance helpers live under `FirstRelics.dev`. They are not part of the supported API and may change in any version.

## Version

Current public version: `1.0.5`.

See `CHANGELOG.md` for the full history.

## License and credits

The module's code, relic texts and artwork are released under the MIT license; see `LICENSE.md`. The relic art is AI-assisted painted artwork prepared for this module. Issues and pull requests are welcome.

This module is an independent product and is not affiliated with, endorsed or sponsored by Foundry Gaming LLC, Wizards of the Coast, Hasbro, or any other rights holder. It contains no rules text from their books: it refers to classes and class features by name so that it can work alongside them. *Dungeons & Dragons* is a trademark of Wizards of the Coast.

This work includes material taken from the System Reference Document 5.2 ("SRD 5.2") by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.
