# PF2e Rune Browser 0.1.4

Bundled with Ultimate Slop Interface for Foundry v14. Enable the module in a PF2e world. Open the details page of a weapon or armor and choose a property rune slot. The original dropdown is also available. The picker can be disabled in settings.

Select a rune to inspect its level, cost, rarity, traits and description. Open its compendium entry when available. Apply or clear affects only the selected slot. Closing without applying leaves the item unchanged.

PF2e controls eligibility and automation. The catalog contains fallback IDs and values. Test changes on +1 weapons and armor, multiple slots, ABP, orichalcum and specific items. Reopen the picker if its source sheet changes.

## References

- [PF2e rune data](https://github.com/foundryvtt/pf2e/blob/v14-dev/src/module/item/physical/runes.ts)
- [Weapon sheet](https://github.com/foundryvtt/pf2e/blob/v14-dev/src/module/item/weapon/sheet.ts)
- [Armor sheet](https://github.com/foundryvtt/pf2e/blob/v14-dev/src/module/item/armor/sheet.ts)
- [Foundry ApplicationV2](https://foundryvtt.com/api/classes/foundry.applications.api.ApplicationV2.html)
- [Foundry TextEditor](https://foundryvtt.com/api/classes/foundry.applications.ux.TextEditor.html)
- [PF2e RU Proto terminology](https://gitlab.com/bearlongstrider/pf2e-ru-proto)

PF2e was developed by the Foundry PF2e Volunteer Development Team. Pathfinder belongs to Paizo. This is an unofficial module and is not endorsed by Paizo or Foundry. Rule text, artwork and compendiums are supplied by the installed system.
