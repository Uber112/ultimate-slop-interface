import {english} from '../english.mjs';
import { CATALOG } from './catalog.mjs';
const runeTitle = slug => slug.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/-/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
import { escapeHTML as h, normalize, slugCandidates, priceInGP, filterRunes, canChangeSlot, commitSelection } from './core.mjs';

const ID = 'ultimate-slop-interface';
const external = () => game.modules.get('pf2e-rune-browser')?.active;
const t = key => english(`RuneBrowser.${key}`);
const loc = key => english(key);
const money = value => {
  if(value==null||!Number.isFinite(Number(value)))return "–";
  const cp=Math.round(Number(value)*100);
  const parts=[["gp",Math.floor(cp/100)],["sp",Math.floor(cp%100/10)],["cp",cp%10]];
  const fmt=new Intl.NumberFormat(game.i18n.lang);
  const coins=parts.filter(([u,n])=>n>0||(!cp&&u==="gp")).map(([u,n])=>'<b data-coin="'+u+'">'+h(fmt.format(n))+' '+h(loc('EquipmentBrowser.'+u))+'</b>');
  return '<span class="usi-rune-money">'+coins.join(" ")+'</span>';
};
const notifyError = error => { console.error(`${ID} |`, error); ui.notifications.error(t('Error')); };
let indexPromise;

function getIndex() {
  if (!indexPromise) {
    const pack = game.packs.get('pf2e.equipment-srd');
    if (!pack) return Promise.reject(new Error('PF2e equipment compendium is unavailable'));
    indexPromise = pack.getIndex({fields: ['system.slug', 'system.level.value', 'system.price.value',
      'system.description.value', 'system.traits.rarity', 'system.traits.value', 'system.usage.value']})
      .catch(error => { indexPromise = undefined; throw error; });
  }
  return indexPromise;
}

function plainHTML(html) {
  const node = document.createElement('div');
  node.innerHTML = (html ?? '').replace(/<\/(p|div|li|h[1-6])>/gi, '</$1> ');
  node.querySelectorAll('section.secret, script, style').forEach(element => element.remove());
  return (node.textContent ?? '').replace(/@\w+\[[^\]]*\]\{([^}]+)\}/g, '$1')
    .replace(/@\w+\[([^\]]*)\]/g, '$1').replace(/\s+/g, ' ').trim();
}

function compactKey(value) {
  return normalize(value).replace(/[^a-z0-9а-я]+/g, '');
}

async function getEntries(item, options) {
  const index = await getIndex();
  const documents = Array.from(index);
  return options.filter(option => option.value).map(option => {
    const fallback = CATALOG[item.type]?.[option.value] ?? {};
    const slugs = [...slugCandidates(option.value), fallback.sourceSlug].filter(Boolean);
    const sourceKeys = new Set(slugs.map(compactKey));
    const doc = (fallback.id && index.get(fallback.id)) || documents.find(doc =>
      slugs.includes(doc.system?.slug) || sourceKeys.has(compactKey(doc.name)));
    const system = doc?.system ?? {};
    const description = plainHTML(system.description?.value);
    const traits = (system.traits?.value ?? []).map(trait => loc(CONFIG.PF2E.equipmentTraits?.[trait] ?? CONFIG.PF2E.weaponTraits?.[trait] ?? trait));
    const name = game.i18n.lang==='en' ? (option.text.trim() || doc?.name || runeTitle(option.value)) : runeTitle(option.value);
    return {slug: option.value, name, level: system.level?.value ?? fallback.level ?? null,
      price: priceInGP(system.price?.value) ?? fallback.price ?? null,
      rarity: system.traits?.rarity ?? fallback.rarity ?? '', traits, description,
      uuid: doc ? `Compendium.pf2e.equipment-srd.Item.${doc._id}` : null,
      search: [name, option.value, doc?.name ?? '', description, ...traits].join(' ')};
  });
}

class RuneBrowser extends foundry.applications.api.ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: 'pf2e-runes-{id}', classes: ['pf2e-rune-browser'],
    position: {width: 920, height: 680},
    window: {title: 'RuneBrowser.Title', icon: 'fa-solid fa-gem', resizable: true}
  };

  constructor(sheet, select, entries) {
    super();
    this.sheet = sheet;
    this.select = select;
    this.entries = entries;
    this.expectedValue = select.value;
    this.selected = entries.find(entry => entry.slug === select.value) ?? entries[0];
    this.request = 0;
    this.editable = canChangeSlot(sheet, select);
  }

  async _renderHTML() {
    const item = this.sheet.item ?? this.sheet.document;
    return `<div class="rb-shell">
      <header class="rb-heading"><strong>${h(item.name)}</strong><span>${h(t(item.type === 'armor' ? 'Armor' : 'Weapon'))}</span></header>
      <div class="rb-filters">
        <label class="rb-search">${h(t('Search'))}<input type="search" name="query" placeholder="${h(t('SearchHint'))}" autocomplete="off"></label>
        <label>${h(t('MaxLevel'))}<input type="number" name="level" min="0" max="30" placeholder="—"></label>
        <label>${h(t('MaxPrice'))}<input type="number" name="price" min="0" step="0.01" placeholder="—"></label>
        <label>${h(t('Rarity'))}<select name="rarity"><option value="">${h(t('All'))}</option>${['common','uncommon','rare','unique'].map(rarity => `<option value="${rarity}">${h(loc(CONFIG.PF2E.rarityTraits?.[rarity] ?? rarity))}</option>`).join('')}</select></label>
      </div>
      <div class="rb-workspace"><section class="rb-results" aria-label="${h(t('Runes'))}">
        <div class="rb-list-toolbar"><span class="rb-count" role="status"></span><label>${h(t('Sort'))}<select name="sort">${['name','level','price'].map(key => `<option value="${key}">${h(t(key))}</option>`).join('')}</select></label></div>
        <div class="rb-list"></div></section>
        <section class="rb-details" aria-label="${h(t('Description'))}"></section></div>
      <footer class="rb-footer"><span>${h(t(this.editable ? 'ApplyHint' : 'ReadOnly'))}</span><button type="button" class="rb-clear" ${this.editable && this.expectedValue ? '' : 'disabled'}>${h(t('Remove'))}</button><button type="button" class="rb-apply" ${this.editable && this.selected ? '' : 'disabled'}>${h(t('Apply'))}</button></footer>
    </div>`;
  }

  _replaceHTML(result, content) { content.innerHTML = result; }

  _onRender(context, options) {
    super._onRender(context, options);
    const root = this.element;
    root.querySelectorAll('.rb-filters input, .rb-filters select, [name="sort"]').forEach(input => {
      input.addEventListener('input', () => this.drawList());
    });
    root.querySelector('.rb-list').addEventListener('click', event => {
      const row = event.target.closest('[data-rune]');
      if (!row) return;
      this.selected = this.entries.find(entry => entry.slug === row.dataset.rune);
      this.markSelection();
      void this.drawDetails();
    });
    root.querySelector('.rb-apply').addEventListener('click', () => this.apply(this.selected?.slug));
    root.querySelector('.rb-clear').addEventListener('click', () => this.apply(''));
    this.drawList();
    void this.drawDetails();
  }

  drawList() {
    const root = this.element;
    const filters = Object.fromEntries(['query','level','price','rarity','sort'].map(key => [key, root.querySelector(`[name="${key}"]`).value]));
    const entries = filterRunes(this.entries, filters);
    root.querySelector('.rb-count').textContent = `${entries.length} / ${this.entries.length}`;
    root.querySelector('.rb-list').innerHTML = entries.length ? entries.map(entry => `<button type="button" class="rb-row" data-rarity="${h(entry.rarity)}" data-rune="${h(entry.slug)}" aria-pressed="false">
      <span class="rb-row-top"><strong>${h(entry.name)}</strong>${entry.slug === this.expectedValue ? `<span class="rb-equipped">${h(t('Installed'))}</span>` : ''}</span>
      <span class="rb-row-meta"><span>${h(t('Level'))} ${h(entry.level ?? '—')}</span><span class="rb-price">${money(entry.price)}</span></span>
      <span class="rb-excerpt">${h(entry.description || t('SelectToRead'))}</span></button>`).join('') : `<p class="rb-empty">${h(t('NoResults'))}</p>`;
    this.markSelection();
  }

  markSelection() {
    this.element.querySelectorAll('[data-rune]').forEach(row => {
      const selected = row.dataset.rune === this.selected?.slug;
      row.classList.toggle('rb-selected', selected);
      row.setAttribute('aria-pressed', String(selected));
    });
  }

  async drawDetails() {
    const request = ++this.request;
    const entry = this.selected;
    const panel = this.element.querySelector('.rb-details');
    if (!entry) { panel.textContent = t('NoResults'); return; }
    panel.innerHTML = `<div class="rb-detail-heading" data-rarity="${h(entry.rarity)}"><span class="rb-eyebrow">${h(t('PropertyRune'))}</span><h2>${h(entry.name)}</h2></div>
      <div class="rb-stats"><div><span>${h(t('Level'))}</span><strong>${h(entry.level ?? '—')}</strong></div><div><span>${h(t('Price'))}</span><strong class="rb-price">${money(entry.price)}</strong></div></div>
      <div class="rb-traits" data-rarity="${h(entry.rarity)}">${[loc(CONFIG.PF2E.rarityTraits?.[entry.rarity] ?? entry.rarity), ...entry.traits].filter(Boolean).map(trait => `<span>${h(trait)}</span>`).join('')}</div>
      <h3>${h(t('WhatItDoes'))}</h3><div class="rb-description" aria-live="polite">${h(t('Loading'))}</div>
      ${entry.uuid ? `<button type="button" class="rb-source"><i class="fa-solid fa-book-open" aria-hidden="true"></i> ${h(t('OpenSource'))}</button>` : ''}`;
    const description = panel.querySelector('.rb-description');
    try {
      const doc = entry.uuid ? await fromUuid(entry.uuid) : null;
      if (request !== this.request || !panel.isConnected) return;
      const sourceButton = panel.querySelector('.rb-source');
      if (doc) sourceButton?.addEventListener('click', () => doc.sheet.render(true));
      else sourceButton?.remove();
      const raw = doc?.system.description?.value;
      if (!raw) { description.textContent = t('MissingDescription'); return; }
      const editor = foundry.applications.ux.TextEditor.implementation;
      const html = await editor.enrichHTML(raw, {async: true, secrets: false, relativeTo: doc});
      if (request !== this.request || !panel.isConnected) return;
      description.innerHTML = html;
    } catch (error) {
      if (request !== this.request || !panel.isConnected) return;
      description.textContent = t('DescriptionError');
      const retry = document.createElement('button');
      retry.type = 'button'; retry.textContent = t('Retry');
      retry.addEventListener('click', () => { void this.drawDetails(); });
      description.append(retry);
      console.error(`${ID} | description`, error);
    }
  }

  async apply(value) {
    if (value === undefined) return;
    try {
      commitSelection(this.sheet, this.select, value, this.expectedValue);
      await this.close();
    } catch (error) {
      console.warn(`${ID} | selection rejected`, error);
      ui.notifications.warn(t('Stale'));
    }
  }
}

function enhanceSheet(sheet, html) {
  if (game.system.id !== 'pf2e' || external() || !game.settings.get(ID, 'runeBrowser')) return;
  const item = sheet.item ?? sheet.document;
  if (!['weapon', 'armor'].includes(item?.type)) return;
  const root = html instanceof HTMLElement ? html : html?.[0];
  if (!root) return;
  for (const select of root.querySelectorAll('select[name^="system.runes.property."]')) {
    if (select.dataset.runeBrowser) continue;
    select.dataset.runeBrowser = 'true';
    const wrapper = document.createElement('div');
    wrapper.className = 'rb-slot';
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'rb-slot-button';
    button.title = t('BrowseHint');
    const sync = () => {
      const name = game.i18n.lang==='en' ? select.selectedOptions[0]?.textContent?.trim() : runeTitle(select.value);
      const data = CATALOG[item.type]?.[select.value];
      button.innerHTML = `<span>${h(name || t('Choose'))}</span><small>${data ? `${h(t('Level'))} ${data.level} · ${money(data.price)}` : h(t('BrowseHint'))}</small><i class="fa-solid fa-gem" aria-hidden="true"></i>`;
    };
    sync();
    select.addEventListener('change', sync);
    button.addEventListener('click', async () => {
      if (!canChangeSlot(sheet, select)) return ui.notifications.warn(t("ReadOnly"));
      button.disabled = true;
      try {
        const entries = await getEntries(item, Array.from(select.options));
        if (!canChangeSlot(sheet, select)) return ui.notifications.warn(t("Stale"));
        await new RuneBrowser(sheet, select, entries).render({force: true});
      } catch (error) { notifyError(error); }
      finally { button.disabled = false; }
    });
    // Keep the native control available as a fallback and the PF2e form event target.
    const fallback = document.createElement('details');
    fallback.className = 'rb-native';
    const summary = document.createElement('summary'); summary.textContent = t('Native');
    select.before(wrapper); wrapper.append(button, fallback); fallback.append(summary, select);
  }
}

Hooks.once('init', () => {
  game.settings.register(ID, 'runeBrowser', {name: 'RuneBrowser.Setting', hint: 'RuneBrowser.SettingHint', scope: 'client', config: true,
    type: Boolean, default: true, requiresReload: true});
});
Hooks.on('renderItemSheet', enhanceSheet);
Hooks.on('renderWeaponSheetPF2e', enhanceSheet);
Hooks.on('renderArmorSheetPF2e', enhanceSheet);
Hooks.on('renderItemSheetV2', enhanceSheet);
Hooks.on('renderApplicationV2', enhanceSheet);
Hooks.on('updateCompendium', pack => { if (pack.collection === 'pf2e.equipment-srd') indexPromise = undefined; });

// The inventory shortcut opens the PF2e item details. Only a specific
// native property field can launch a picker with a valid form target.
const requested = new WeakSet();
function showSlots(sheet, html) {
  if (!requested.has(sheet)) return;
  const root = html instanceof HTMLElement ? html : html?.[0];
  if (!root) return;
  requested.delete(sheet);
  requestAnimationFrame(async () => {
    try {
      if (!root.isConnected) return;
      await sheet.activateTab?.('details');
      if (!root.isConnected) return;
      const slots = [...root.querySelectorAll('select[name^="system.runes.property."]')];
      const available = slots.filter(select => canChangeSlot(sheet, select));
      const target = available.find(select => !select.value) ?? available[0] ?? slots[0];
      const control = target?.closest('.rb-slot')?.querySelector('.rb-slot-button') ?? target
        ?? root.querySelector('[name="system.runes.potency"]');
      control?.scrollIntoView?.({block:'nearest'});
      control?.focus?.({preventScroll:true});
      if (!slots.length) ui.notifications.info(t('NoSlot'));
    } catch (error) { notifyError(error); }
  });
}
async function openRunes(item) {
  if (!['weapon','armor'].includes(item?.type) || item.isIdentified === false || !item.sheet) return;
  const sheet = item.sheet;
  requested.add(sheet);
  if (sheet.minimized || sheet._minimized) await sheet.maximize?.();
  if (sheet.rendered && (sheet.element?.[0] ?? sheet.element)?.isConnected) {
    if (sheet.bringToFront) sheet.bringToFront();
    else sheet.bringToTop?.();
    showSlots(sheet, sheet.element);
    return;
  }
  return sheet.render(true);
}

for (const hook of ['renderItemSheet','renderWeaponSheetPF2e','renderArmorSheetPF2e','renderItemSheetV2']) Hooks.on(hook, showSlots);
Hooks.once('ready', () => {
  if (game.system.id !== 'pf2e') return;
  const mod=game.modules.get(ID);
  mod.api = {...mod.api, openRunes};
});
