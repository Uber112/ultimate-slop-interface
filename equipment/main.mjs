import {english} from '../english.mjs';
import {EquipmentBrowser} from './browser.mjs';
import {clearIndex} from './indexer.mjs';

const ID = 'ultimate-slop-interface';
const external = () => game.modules.get('pf2e-equipment-browser')?.active;
let browser;

function unwrap(html) {
  return html instanceof HTMLElement ? html : html?.[0] instanceof HTMLElement ? html[0] : null;
}

function openBrowser(actor = null, slot = '') {
  const standalone = game.modules.get('pf2e-equipment-browser');
  if (!slot && standalone?.active && standalone.api?.open) return standalone.api.open(actor);
  browser ??= new EquipmentBrowser();
  if (!browser.cartBusy && actor?.id) {
    browser.sourceActor = actor;
    browser.cartActorId = actor.uuid ?? actor.id;
  }
  browser.focusSlot(slot);
  if (browser.rendered) {
    browser.renderCart();
    if (browser.minimized) void browser.maximize();
    browser.bringToFront?.();
    return browser;
  }
  return browser.render({force: true});

}

function actorFromButton(button) {
  const actorId = button.dataset.pebActorId;
  if (actorId) return game.actors?.get?.(actorId) ?? game.actors?.contents?.find(actor => actor.id === actorId) ?? null;
  return Object.values(ui.windows ?? {}).find(app => unwrap(app?.element)?.contains(button))?.actor ?? null;
}

function interceptNavigator(event, actor = null) {
  if (event.shiftKey) return false;
  event.preventDefault();
  event.stopImmediatePropagation();
  void openBrowser(actor);
  return true;
}

/** Replace PF2e's inventory-section navigator while preserving it on Shift-click. */
export function injectSheetNavigator(app, html) {
  if (external() || game.system.id !== 'pf2e') return;
  const root = unwrap(html);
  if (!root) return;
  for (const button of root.querySelectorAll('[data-inventory] [data-action="browse-equipment"]')) {
    if (button.dataset.pebBound === 'true') continue;
    button.dataset.pebBound = 'true';
    if (app?.actor?.id) button.dataset.pebActorId = app.actor.id;
    button.dataset.tooltip = english('EquipmentBrowser.NavigatorHint');
    button.addEventListener('click', event => interceptNavigator(event, app?.actor), {capture: true});
  }
}

/** Fallback for custom PF2e sheets that do not emit a standard render hook. */
export function interceptUnboundSheetNavigator(event) {
  const button = event.target?.closest?.('[data-inventory] [data-action="browse-equipment"]') ?? null;
  if (!button || button.dataset.pebBound === 'true') return false;
  return interceptNavigator(event, actorFromButton(button));
}

Hooks.once('init', () => {
  game.settings.register(ID, 'includeAllPacks', {
    name: 'EquipmentBrowser.Settings.IncludeAllPacks.Name',
    hint: 'EquipmentBrowser.Settings.IncludeAllPacks.Hint',
    scope: 'world', config: true, type: Boolean, default: false,
    onChange: () => { clearIndex(); browser?.close(); browser = undefined; }
  });
});

Hooks.once('ready', () => {
  if (game.system.id !== 'pf2e') return;
  const mod = game.modules.get(ID);
  mod.api = {...mod.api, openShop: openBrowser, shopActor: () => browser?.sourceActor, acceptCartDrop: drop => browser?.checkout(true, drop), clearShopIndex: clearIndex};
  if (external()) return;
  document.addEventListener('click', interceptUnboundSheetNavigator, {capture: true});
});

Hooks.on('renderActorSheet', (app, html) => injectSheetNavigator(app, html));
Hooks.on('renderCharacterSheetPF2e', (app, html) => injectSheetNavigator(app, html));
