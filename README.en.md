# Ultimate Slop Interface · 0.1.208

Foundry VTT 14 with Pathfinder Second Edition 8.x. [Русское руководство](README.ru.md)

## Install or update

In Foundry Setup, open **Add-on Modules → Install Module**. Paste the following address into **Manifest URL** and click **Install**.

```text
https://github.com/Uber112/ultimate-slop-interface/releases/latest/download/module.json
```

Continue at step 3 below. For subsequent releases, use the module update button in Foundry.

### Manual installation

1. Close the world. Keep a backup of the previous module folder outside the modules directory.
2. Download [ultimate-slop-interface.zip](https://github.com/Uber112/ultimate-slop-interface/releases/download/v0.1.208/ultimate-slop-interface.zip) and extract its contents into `Data/modules/ultimate-slop-interface`. Replace the previous module folder. Check that the manifest is at `Data/modules/ultimate-slop-interface/module.json`.
3. Restart Foundry. In a PF2e world, disable the legacy `dusk-pf2e` module and enable **Ultimate Slop Interface** under Manage Modules.
4. Select a token you own. Double-click to open USI or Alt + double-click for the native sheet.

## Settings

Open **Configure Settings → Ultimate Slop Interface → Configure USI**. Search across all sections by name or description. The counters show how many options are on. Changes apply in this browser when you choose **Save and reload**. Clear search before resetting a section. Reset turns on the features in that section without touching your layouts or journal history. Previous feature choices are retained on update.

- **General** controls chat styling, check and damage dialog appearance, journal, actor picker, native sheet shortcut and undo. Turn off the roll dialog preview to restore native PF2e styling.
- **Bottom HUD** and **HUD sections** control the bottom bar, dice roller, page layouts, sync and shortcuts. Some switches are unavailable while the HUD is off.
- **Character sheet** controls tabs, level highlights, editing and checks. Disable the character tab to restore native token double-click behavior.
- **Tokens** and **Combat** control portraits, familiars, initiative, markers, action economy, spell slots and movement.
- **Game Master** contains directory and studio tools. It is hidden for players.
- **Scale** previews changes from 60% to 150%. Apply saves separately for this world, user and browser. Cancel restores the previous size.

Use the sheet palette for Classic or BG3 and character colors. The dice roller remembers the illustrated or Dice So Nice view. The optional 3D view requires an active Dice So Nice installation with die previews. Select a journal entry to advance or switch tabs. [Journal index with spoilers](JOURNAL.md).

The main Foundry settings list also contains a world-wide equipment pack option for the GM and a local rune picker option. Content from system packs uses its own localization.

## Shortcuts and recovery

- Alt + D toggles the interface. Alt + Shift + D opens the actor picker.
- Ctrl + 1 selects the main HUD page. Ctrl + 2 through Ctrl + 0 select custom pages.
- F2, F3 and F4 open actor, scene and item directories for the GM.

If the HUD is missing, verify token ownership and the Bottom HUD and Follow selection switches. If the previous UI remains after an update, verify the folder and reload with Ctrl + F5. Report problems with reproduction steps, role, actor type, Foundry, PF2e and USI versions, and the first console error.

Includes PF2e Equipment Browser, Rune Browser, Aftermath Quick Directories and Token Studio. See [equipment credits](equipment/UPSTREAM.md), [rune credits](runes/UPSTREAM.md) and [GM tools license](gm/LICENSE).

## Shopping and runes

Choose a character in the shop, search by name or properties and add items to the cart. Check the buyer, quantities and total before paying. Some conditional bonuses may be missing from filters. Open the original item to verify them. The GM can select the available compendium packs in settings.

Open a weapon or armor item and select a property rune slot. Compare levels, prices and effects. Applying or clearing a rune affects only that slot. Close the picker without applying to leave the item unchanged.

[Report a bug](https://github.com/Uber112/ultimate-slop-interface/issues)
