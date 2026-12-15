# The First Relics v0.11.0

The First Relics is a Foundry VTT module for dnd5e campaigns. It adds fourteen evolving legendary relics with affinity progression, staged powers, true-name unlocks, GM dashboard tools, dnd5e activities, and custom item art.

## Requirements

- Foundry Virtual Tabletop v14.
- dnd5e system 6.0.0 or later.
- Midi-QOL is recommended for the richest automation coverage, but the module keeps manual reminder paths for powers that need GM adjudication.

## Languages

- English.

## Included Content

- 14 relic item frameworks with Dormant, Awakened, and Exalted stages: one for each of the twelve Player's Handbook classes, one for the Artificer (*Eberron: Forge of the Artificer*), and one for the Monster Hunter (*Grim Hollow: Player's Guide*). A relic for a class your world does not use is simply never attuned.
- A **Final Form** for every relic, unlocked at 1000 Affinity once all of the relic's hidden requirements are completed: the Signature Ability and true name unlock, all Universal Relic Bonuses increase from Exalted `+3` to `+5`, and maximum charges increase from `10` to `15`.
- Progressive player-facing manifestations in item descriptions: Dormant at acquisition, Awakened at 300 Affinity, Exalted at 750, and Final Form at 1000; GM-only origin and hidden sorrow remain outside player item text.
- Affinity, memory, dream, hidden requirement, and signature unlock data.
- Generated dnd5e item activities and Active Effects where the workflow can be represented natively.
- Helper automation for supported powers, with GM-facing reminder cards for complex effects that should stay under table adjudication.
- A per-relic, GM-only **Relic Refuses Attunement** control in the Relics GM Dashboard. Refusing relics clear and block attunement, suppress their passive bonuses, and prevent their activities or automation helpers from being used until the GM allows attunement again.
- GM dashboard actions for creating relics, rebuilding existing copies, syncing stages, test-lab checks, QA audits, and release checks.
- AI-assisted painted WebP item art for every relic and every form (Dormant, Awakened, Exalted, Final Form); a relic's item image changes as it grows.

## Automation Scope

The First Relics is designed as a Foundry-ready relic toolkit, not a replacement for GM judgment. It provides native dnd5e activities, Active Effects, helper automation, and clear GM reminders. Effects that depend on table context, placement, narrative timing, multiple targets, or post-roll judgment remain GM-adjudicated by design.

## Artwork Disclosure

The relic icons in `art/icons/v1/` and the per-form item art in `art/icons/stages/` are AI-assisted painted WebP assets prepared for this module. They are released under the same MIT license as the rest of the module.

## Installation

In Foundry, open **Add-on Modules → Install Module** and paste this into **Manifest URL**:

```
https://github.com/Yolgonis/the-first-relics/releases/latest/download/module.json
```

To install by hand instead:

1. In your Foundry `Data/modules/` directory, create a folder named `the-first-relics`.
2. Extract the release zip into that folder, so that `module.json` sits directly inside `Data/modules/the-first-relics/`.
3. Restart Foundry, then enable **The First Relics** in your world under **Manage Modules**.
4. As GM, open the dashboard from the gem button in the Token controls, or run:

```js
await FirstRelics.createAll()
```

If you are replacing an older copy of the module, rebuild existing relic item copies once:

```js
await FirstRelics.syncAllInventoryStages()
```

## Awarding Affinity During a Session

Select the token of a character who carries a relic and press **Alt+R** (or the bolt tool in the Token controls). The **Quick Affinity Award** window lists that relic's affinity events; type a few letters to filter them and click one to apply it. A custom amount with a short note works too. With no token selected, the window offers every relic carried by a player character.

- **Undo last change** takes back the newest Affinity change; pressing it again puts the change back.
- **Show this deed in the bearer's journal** and **The relic whispers a line to its bearer** can be switched per award. The whisper is one of the relic's own approving or disapproving lines, sent to the players who carry it; a relic that has just spoken stays quiet for a while (10 minutes by default).
- **Session summary** lists what changed in the last 12 hours for every relic: Affinity before and after, deeds, manual edits, dreams and memories, and form changes. It can be whispered to the GM chat.

The same actions are available to macros: `FirstRelics.award(relicId, { eventId })`, `FirstRelics.undoLastAward()`, `FirstRelics.sessionSummary(hours)`.

## The Bearer's Journal

A player whose character carries a relic can open its journal from the **Relic Journal** button on the relic's item sheet or from the book tool in the Token controls. It shows the relic's current form and mood, a line in the relic's voice, the dreams it has sent, the memories it has shared, and the deeds it approved or did not approve.

The journal only shows what the relic has revealed. Hidden requirements, your notes, the lore's origin and hidden sorrow, unsent dreams, locked memories and manual Affinity edits never appear, and the true name stays sealed until the Final Form. A GM can open any relic's journal from the Affinity Dashboard (**Bearer's Journal**) and sees exactly what the bearer sees.

Three world settings control it: whether players have the journal at all, whether deeds are listed, and whether exact Affinity numbers are shown (off by default).

The journal controls what the interface shows. Relic progress is world data and the relic texts ship with the module, so a player who goes looking in the browser console can still read them.

## Relic Progress and Backups

A relic's Affinity, timeline, requirements, dreams and memories are world data. Three things protect them:

- When an Affinity change would move a relic to another form (for example 299 to 300), the GM is asked first and shown what changes: the bonus, the charges, the abilities unlocked or locked again, and who carries the relic. Declining leaves everything as it was.
- The module remembers the last 30 progress entries that an Affinity change replaced. `FirstRelics.listProgressBackups()` lists them and `await FirstRelics.restoreProgressBackup(0)` puts the newest one back.
- **Export Relic Progress** in the GM Control Panel (or `FirstRelics.exportProgress()`) saves everything as a JSON file. `await FirstRelics.importProgress(text)` reads such a file back and brings every relic item to the form its imported Affinity calls for.

A relic item is only rebuilt when its form changes. Awarding Affinity inside one form no longer touches the item on the character.

## After a System Update

When a GM loads the world, the module checks that the installed dnd5e version still has every actor and item field it relies on and that every relic effect still changes the character it is applied to. If the system renamed or removed something, the GM gets a warning instead of a relic feature silently switching off. To see the full report at any time:

```js
FirstRelics.checkCompatibility()
```

For a deeper check, run the **Compatibility Smoke Test** from the GM Control Panel (or `await FirstRelics.runSmokeTest()`). It builds a temporary character for each relic, runs the real workflows behind every hook-driven passive (rolling damage, taking damage, starting combat, casting, dropping to 0 hit points, resting) and reports which ones passed, failed, were skipped for a missing optional module, or need a manual look. It takes a few seconds, deletes everything it created, and never touches campaign characters, relic progress or the world clock. Run it between sessions, not while a combat is in progress.

## Release Check

The module includes a built-in release check for manifest metadata, documentation version text, public API exports, diagnostics, relic cleanup, QA matrix coverage, runtime coverage, and test-lab state:

```js
await FirstRelics.runReleaseCheck()
```

A clean public build should report `RELEASE READY`.

## Version

Current public version: `0.11.0`.

See `CHANGELOG.md` for the full development history.

## License and Use

MIT. See `LICENSE.md`. Issues and pull requests are welcome.

This package is an independent module for Foundry Virtual Tabletop and is not affiliated with Foundry Gaming LLC, Wizards of the Coast, Hasbro, Ghostfire Gaming, or any other third-party rights holder. The Monster Hunter relic refers to that class's features by name only; you need the class's own source to use it.
