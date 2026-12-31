import {english} from '../english.mjs';
import {escapeHTML as h, filterEntries, plainText, SKILLS} from './core.mjs';
import {buildIndex, clearIndex} from './indexer.mjs';
import {cartTotal, defaultInventoryActor, eligibleInventoryActors, transferCartLines} from './cart.mjs';

const ID = 'pf2e-equipment-browser';
const RESULT_PAGE_SIZE = 100;
const t = key => english(`EquipmentBrowser.${key}`);
const loc = key => english(key);
const typeLabel = type => loc(`TYPES.Item.${type}`);
const rarityLabel = rarity => loc(CONFIG.PF2E.rarityTraits?.[rarity] ?? rarity);

function priceParts(copper) {
  if (copper === null) return [];
  const gp = Math.floor(copper / 100); copper %= 100;
  const sp = Math.floor(copper / 10); const cp = copper % 10;
  return [[gp, 'gp'], [sp, 'sp'], [cp, 'cp']].filter(([amount]) => amount).length
    ? [[gp, 'gp'], [sp, 'sp'], [cp, 'cp']].filter(([amount]) => amount)
    : [[0, 'gp']];
}

function formatPrice(copper) {
  if (copper === null) return '—';
  return priceParts(copper).map(([amount, unit]) => `${amount} ${t(unit)}`).join(' ');
}

function formatPriceHTML(copper) {
  if (copper === null) return '<span class="peb-price-empty">—</span>';
  return `<span class="peb-price">${priceParts(copper).map(([amount, unit]) => `<span class="peb-price-coin peb-price-${unit}" data-coin="${unit}">${h(amount)} ${h(t(unit))}</span>`).join('')}</span>`;
}

function options(values, selected = '') {
  return values.map(([value, label]) => `<option value="${h(value)}" ${value === selected ? 'selected' : ''}>${h(label)}</option>`).join('');
}

function multiSelect(name, label, values) {
  return `<div class="peb-filter-field"><span class="peb-field-label">${h(label)}</span>
    <details class="peb-multiselect" data-filter-name="${h(name)}">
      <summary><span class="peb-multiselect-value">${h(t('All'))}</span></summary>
      <div class="peb-multiselect-options">${values.map(([value, optionLabel]) => `<label><input type="checkbox" name="${h(name)}" value="${h(value)}"><span>${h(optionLabel)}</span></label>`).join('')}</div>
    </details>
  </div>`;
}

function repairDescription(html = '') {
  // Some Russian compendium translations contain U+FFFD where PF2e's
  // one-action diamond should be. Restore the regular system action glyph.
  return String(html).replace(/\uFFFD/g, '<span class="action-glyph">1</span>');
}

const FUNCTION_OPTIONS = [
  ['', 'AllFunctions'], ['perception', 'Perception'], ['defense:ac', 'ArmorClass'], ['save:any', 'AllSaves'],
  ['save:fortitude', 'Fortitude'], ['save:reflex', 'Reflex'], ['save:will', 'Will'], ['attack', 'Attacks'],
  ['damage', 'Damage'], ['speed:any', 'AllSpeeds'], ['speed:land', 'LandSpeed'], ['speed:fly', 'FlySpeed'],
  ['speed:swim', 'SwimSpeed'], ['speed:climb', 'ClimbSpeed'], ['speed:burrow', 'BurrowSpeed'],
  ['resistance', 'Resistances'], ['immunity', 'Immunities'], ['weakness', 'Weaknesses'], ['hp', 'HitPoints'],
  ['temp-hp', 'TemporaryHP'], ['sense', 'Senses'], ['spell', 'GrantedSpell'], ['activation', 'HasActivation']
];
function facetLabel(facet) {
  if (facet.startsWith('skill:')) return loc(CONFIG.PF2E.skills?.[facet.slice(6)]?.label ?? facet.slice(6));
  if (facet.startsWith('activation:')) return `${t('Activation')}: ${t(`Action${facet.slice(11)}`)}`;
  const exact = Object.fromEntries(FUNCTION_OPTIONS.map(([value, key]) => [value, key]));
  if (exact[facet]) return t(exact[facet]);
  const [kind, detail] = facet.split(':');
  const groups = {resistance: 'Resistances', immunity: 'Immunities', weakness: 'Weaknesses', damage: 'Damage', sense: 'Senses'};
  if (groups[kind] && detail) {
    const key = CONFIG.PF2E.damageTypes?.[detail] ?? CONFIG.PF2E.resistanceTypes?.[detail]
      ?? CONFIG.PF2E.immunityTypes?.[detail] ?? CONFIG.PF2E.weaknessTypes?.[detail] ?? CONFIG.PF2E.senses?.[detail];
    return `${t(groups[kind])}: ${key ? loc(key) : detail}`;
  }
  return facet;
}

export class EquipmentBrowser extends foundry.applications.api.ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: 'usi-equipment-shop', classes: [ID], position: {width: 1180, height: 760},
    window: {title: 'EquipmentBrowser.Title', icon: 'fa-solid fa-store', resizable: true}
  };

  constructor(options = {}) {
    super(options);
    this.slot = '';
    this.entries = [];
    this.selected = null;
    this.loading = true;
    this.progress = '';
    this.request = 0;
    this.filteredEntries = [];
    this.resultLimit = RESULT_PAGE_SIZE;
    this.cart = new Map();
    this.cartActorId = '';
    this.cartBusy = false;
  }

  async _renderHTML() {
    return `<div class="peb-shell"><div class="peb-body">
        <aside class="peb-filters">
          <div class="peb-mode" role="tablist"><button type="button" class="active" data-mode="equipment"><i class="fa-solid fa-shield-halved"></i>${h(t('EquipmentMode'))}</button><button type="button" data-mode="consumable"><i class="fa-solid fa-flask"></i>${h(t('ConsumableMode'))}</button></div>
          <input type="hidden" name="mode" value="equipment">
          <button type="button" class="peb-slot-filter" title="${h(t('ClearSlot'))}" hidden><i class="fa-solid fa-filter"></i><span></span><i class="fa-solid fa-xmark"></i></button>
          <input class="peb-search" type="search" name="query" aria-label="${h(t('Search'))}" placeholder="${h(t('SearchHint'))}" autocomplete="off">
          <div class="peb-compact-ranges"><label class="peb-range-row"><span>${h(t('LevelRange'))}</span><span class="peb-range-inputs"><input type="number" name="minLevel" min="0" max="30" aria-label="${h(t('MinLevel'))}" placeholder="${h(t('MinimumShort'))}"><i>–</i><input type="number" name="maxLevel" min="0" max="30" aria-label="${h(t('MaxLevel'))}" placeholder="${h(t('MaximumShort'))}"></span></label>
          <label class="peb-range-row"><span>${h(t('PriceRangeGP'))}</span><span class="peb-range-inputs"><input type="number" name="minPrice" min="0" step="0.01" aria-label="${h(t('MinPriceGP'))}" placeholder="${h(t('MinimumShort'))}"><i>–</i><input type="number" name="maxPrice" min="0" step="0.01" aria-label="${h(t('MaxPriceGP'))}" placeholder="${h(t('MaximumShort'))}"></span></label></div>
          <section class="peb-context" data-filter-mode="equipment"><h3>${h(t('EquipmentProperties'))}</h3>
          ${multiSelect('type', t('ItemType'), [])}
          ${multiSelect('usage', t('Usage'), [['invested', t('Invested')], ['worn', t('Worn')], ['held', t('Held')], ['carried', t('Carried')], ['attached', t('Attached')]])}
          ${multiSelect('skill', t('SkillBonus'), SKILLS.map(skill => [skill, loc(CONFIG.PF2E.skills?.[skill]?.label ?? skill)]))}
          <div class="peb-filter-grid">${multiSelect('bonusType', t('BonusType'), [['item', t('BonusItem')], ['status', t('BonusStatus')], ['circumstance', t('BonusCircumstance')]])}<label class="peb-number-filter"><span>${h(t('MinBonus'))}</span><input type="number" name="bonus" min="0" step="1" placeholder="—"></label></div></section>
          <section class="peb-context" data-filter-mode="consumable" hidden><h3>${h(t('ConsumableProperties'))}</h3>${multiSelect('category', t('ConsumableCategory'), [])}</section>
          <hr>${multiSelect('function', t('Function'), FUNCTION_OPTIONS.filter(([value]) => value).map(([value, key]) => [value, t(key)]))}
          ${multiSelect('activation', t('ActivationCost'), [['1', t('Action1')], ['2', t('Action2')], ['3', t('Action3')], ['reaction', t('Actionreaction')], ['free', t('Actionfree')]])}
          <details class="peb-secondary-filters"><summary><i class="fa-solid fa-sliders"></i>${h(t('AdditionalFilters'))}</summary><div class="peb-secondary-filter-body">${multiSelect('rarity', t('Rarity'), ['common','uncommon','rare','unique'].map(value => [value, rarityLabel(value)]))}
          ${multiSelect('trait', t('Trait'), [])}
          ${multiSelect('source', t('Source'), [])}</div></details>
          <button type="button" class="peb-reset"><i class="fa-solid fa-eraser"></i> ${h(t('Reset'))}</button>
        </aside>
        <section class="peb-results"><div class="peb-toolbar"><span class="peb-count" role="status">${h(t('Loading'))}</span><div class="peb-toolbar-actions"><label>${h(t('Sort'))}<select name="sort">${options([['level', t('Level')], ['name', t('Name')], ['price', t('Price')]])}</select></label><input type="hidden" name="sortDirection" value="asc"><button type="button" class="peb-sort-direction" data-direction="asc" data-tooltip="${h(t('SortAscending'))}" aria-label="${h(t('SortAscending'))}"><i class="fa-solid fa-arrow-up-wide-short"></i></button><button type="button" class="peb-refresh" data-tooltip="${h(t('Refresh'))}"><i class="fa-solid fa-rotate"></i></button><button type="button" class="peb-cart-toggle" data-tooltip="${h(t('Cart'))}" aria-label="${h(t('Cart'))}"><i class="fa-solid fa-cart-shopping"></i><span class="peb-cart-count">0</span></button></div></div><div class="peb-list"></div></section>
        <section class="peb-details"><div class="peb-placeholder"><i class="fa-solid fa-store"></i><p>${h(t('SelectItem'))}</p></div></section>
        <section class="peb-cart" hidden></section>
      </div>
    </div>`;
  }

  _replaceHTML(result, content) { content.innerHTML = result; }

  _onRender(context, options_) {
    super._onRender(context, options_);
    const root = this.element;
    root.querySelector('.peb-filters').addEventListener('input', event => {
      const multiselect = event.target.closest('.peb-multiselect');
      if (multiselect) this.updateMultiselectSummary(multiselect);
      this.drawList();
    });
    root.querySelectorAll('.peb-multiselect').forEach(details => details.addEventListener('toggle', () => {
      if (!details.open) return;
      root.querySelectorAll('.peb-multiselect[open]').forEach(other => { if (other !== details) other.open = false; });
    }));
    root.querySelector('[name="sort"]').addEventListener('input', () => this.drawList());
    root.querySelector('.peb-mode').addEventListener('click', event => {
      const button = event.target.closest('[data-mode]');
      if (button) this.setMode(button.dataset.mode);
    });
    this.syncSlot();
    root.querySelector('.peb-slot-filter').addEventListener('click', () => {
      this.slot = '';
      this.syncSlot();
      this.drawList();
    });
    root.querySelector('.peb-reset').addEventListener('click', () => {
      this.slot = '';
      this.syncSlot();
      this.resetFilters();
      this.populateFunctionOptions(root.querySelector('[name="mode"]').value);
      this.drawList();
    });
    root.querySelector('.peb-refresh').addEventListener('click', () => this.reload());
    root.querySelector('.peb-cart-toggle').addEventListener('click', () => this.openCart());
    root.querySelector('.peb-sort-direction').addEventListener('click', event => {
      const button = event.currentTarget;
      const direction = button.dataset.direction === 'asc' ? 'desc' : 'asc';
      button.dataset.direction = direction;
      root.querySelector('[name="sortDirection"]').value = direction;
      const label = t(direction === 'asc' ? 'SortAscending' : 'SortDescending');
      button.dataset.tooltip = label;
      button.setAttribute('aria-label', label);
      button.querySelector('i').className = `fa-solid fa-arrow-${direction === 'asc' ? 'up' : 'down'}-wide-short`;
      this.drawList();
    });
    root.querySelector('.peb-list').addEventListener('click', event => {
      const addButton = event.target.closest('.peb-row-add');
      if (addButton) {
        const entry = this.entries.find(candidate => candidate.uuid === addButton.closest('[data-uuid]')?.dataset.uuid);
        if (entry) this.addToCart(entry);
        return;
      }
      if (event.target.closest('.peb-more')) {
        this.resultLimit += RESULT_PAGE_SIZE;
        this.renderList();
        return;
      }
      const row = event.target.closest('[data-uuid]');
      if (!row) return;
      this.selected = this.entries.find(entry => entry.uuid === row.dataset.uuid) ?? null;
      this.clearRowExcerpts();
      this.markSelection();
      void this.drawDetails();
    });
    root.querySelector('.peb-shell').addEventListener('dragstart', event => {
      const row = event.target.closest('.peb-row, .peb-cart-line, .peb-detail-head');
      if (!row || !event.dataTransfer) return;
      const uuid = row.dataset.cartUuid || row.dataset.detailUuid || row.dataset.uuid;
      if (!uuid || this.cartBusy) return event.preventDefault();
      const payload = JSON.stringify({type:'Item',uuid,...(row.dataset.cartUuid ? {usiCart:true} : {})});
      event.dataTransfer.setData('text/plain', payload);
      event.dataTransfer.setData('application/json', payload);
      event.dataTransfer.effectAllowed = 'copy';
    });
    root.querySelector('.peb-cart').addEventListener('click', event => this.onCartClick(event));
    root.querySelector('.peb-cart').addEventListener('change', event => this.onCartInput(event));
    void this.load();
  }

  addToCart(entry) {
    const line = this.cart.get(entry.uuid);
    if (line) line.quantity += 1;
    else this.cart.set(entry.uuid, {entry, quantity: 1, checked: true});
    this.updateCartCount();
    if (!this.element.querySelector('.peb-cart').hidden) this.renderCart();
  }

  updateCartCount() {
    const count = [...this.cart.values()].reduce((total, line) => total + line.quantity, 0);
    this.element.querySelector('.peb-cart-count').textContent = String(count);
    this.element.querySelector('.peb-cart-toggle').classList.toggle('has-items', count > 0);
  }

  openCart() {
    const panel = this.element.querySelector('.peb-cart');
    panel.hidden = false;
    this.renderCart();
  }

  cartLines({checkedOnly = false} = {}) {
    return [...this.cart.values()].filter(line => !checkedOnly || line.checked).map(line => ({
      uuid: line.entry.uuid, name: line.entry.name, priceInCopper: line.entry.priceInCopper, quantity: line.quantity
    }));
  }

  recipients() {
    const actors = eligibleInventoryActors();
    const source = this.sourceActor;
    // Unlinked tokens share the base actor's id, but have their own inventory.
    if (source?.isToken && source.isOwner && typeof source.inventory?.add === "function"
        && source.token?.actor === source && !actors.includes(source)) actors.unshift(source);
    return actors;
  }

  renderCart() {
    const panel = this.element.querySelector('.peb-cart');
    const actors = this.recipients();
    const preferred = actors.find(actor => (actor.uuid ?? actor.id) === this.cartActorId) ?? (this.cartActorId ? null : defaultInventoryActor(actors));
    if (preferred) this.cartActorId = preferred.uuid ?? preferred.id;
    panel.inert = this.cartBusy;
    const lines = [...this.cart.values()];
    const selected = lines.filter(line => line.checked);
    const total = cartTotal(this.cartLines({checkedOnly: true}));
    const allChecked = lines.length > 0 && selected.length === lines.length;
    panel.innerHTML = `<div class="peb-cart-panel">
      <header><div class="peb-cart-heading"><span class="peb-cart-heading-icon"><i class="fa-solid fa-cart-shopping"></i></span><div><h2>${h(t('Cart'))}</h2><p>${h(t('CartHint'))}</p></div></div><button type="button" class="peb-cart-close" aria-label="${h(t('Close'))}"><i class="fa-solid fa-xmark"></i></button></header>
      <div class="peb-cart-summary">
        <label class="peb-cart-target"><span>${h(t('Recipient'))}</span><select name="cartActor">${actors.length ? options([...(preferred ? [] : [["", english("USIStore.select")]]), ...actors.map(actor => [actor.uuid ?? actor.id, actor.isToken ? actor.name+" · "+english("USIStore.token") : actor.name])], preferred ? this.cartActorId : "") : `<option value="">${h(t('NoRecipients'))}</option>`}</select></label>
        <div class="peb-cart-total"><span>${h(t('Total'))}</span><strong>${formatPriceHTML(total)}</strong></div>
      </div>
      <div class="peb-cart-select-all"><label class="peb-cart-select-label"><span class="peb-cart-check"><input type="checkbox" name="cartSelectAll" ${allChecked ? 'checked' : ''} aria-label="${h(t('SelectAll'))}"><span class="peb-cart-indicator"></span></span><b>${h(t('SelectAll'))}</b></label><span>${h(t('SelectedCount').replace('{count}', selected.length))}</span></div>
      <div class="peb-cart-lines">${lines.length ? lines.map(({entry, quantity, checked}) => `<article class="peb-cart-line" draggable="true" data-cart-uuid="${h(entry.uuid)}">
        <label class="peb-cart-check"><input type="checkbox" name="cartSelected" ${checked ? 'checked' : ''} aria-label="${h(t('SelectItemForCart').replace('{name}', entry.name))}"><span class="peb-cart-indicator"></span></label>
        <img src="${h(entry.img)}" alt=""><div class="peb-cart-item"><strong>${h(entry.name)}</strong><span>${entry.priceInCopper === null ? h(t('NoPrice')) : formatPriceHTML(entry.priceInCopper)}</span></div>
        <label class="peb-cart-quantity"><span>${h(t('Quantity'))}</span><input type="number" name="cartQuantity" min="1" max="999" step="1" value="${h(quantity)}"></label>
        <button type="button" class="peb-cart-remove" aria-label="${h(t('RemoveFromCart'))}"><i class="fa-solid fa-trash"></i></button>
      </article>`).join('') : `<div class="peb-cart-empty"><i class="fa-solid fa-basket-shopping"></i><p>${h(t('CartEmpty'))}</p></div>`}</div>
      <footer><button type="button" class="peb-cart-free" ${!selected.length || !preferred || this.cartBusy ? 'disabled' : ''}><i class="fa-solid fa-gift"></i> ${h(t('AddFree'))}</button><button type="button" class="peb-cart-buy" ${!selected.length || !preferred || this.cartBusy ? 'disabled' : ''}><i class="fa-solid fa-coins"></i> ${h(t('BuySelected'))}</button></footer>
    </div>`;
  }

  onCartClick(event) {
    if (event.target.closest('.peb-cart-close')) {
      this.element.querySelector('.peb-cart').hidden = true;
      return;
    }
    const row = event.target.closest('[data-cart-uuid]');
    if (event.target.closest('.peb-cart-remove') && row) {
      this.cart.delete(row.dataset.cartUuid);
      this.updateCartCount();
      this.renderCart();
      return;
    }
    if (event.target.closest('.peb-cart-buy')) void this.checkout(false);
    if (event.target.closest('.peb-cart-free')) void this.checkout(true);
  }

  onCartInput(event) {
    if (event.target.name === 'cartActor') {
      this.cartActorId = event.target.value;
      this.renderCart();
      return;
    }
    if (event.target.name === 'cartSelectAll') {
      for (const line of this.cart.values()) line.checked = event.target.checked;
      this.renderCart();
      return;
    }
    const row = event.target.closest('[data-cart-uuid]');
    const line = row ? this.cart.get(row.dataset.cartUuid) : null;
    if (!line) return;
    if (event.target.name === 'cartSelected') line.checked = event.target.checked;
    if (event.target.name === 'cartQuantity') {
      line.quantity = Math.max(1, Math.min(999, Math.trunc(Number(event.target.value) || 1)));
      event.target.value = line.quantity;
      this.updateCartCount();
      this.element.querySelector('.peb-cart-total strong').innerHTML = formatPriceHTML(cartTotal(this.cartLines({checkedOnly:true})));
      return;
    }
    this.updateCartCount();
    this.renderCart();
  }

  async checkout(free, drop = null) {
    if (this.cartBusy) return [];
    const key = drop?.actor?.uuid ?? drop?.actor?.id ?? this.cartActorId;
    const actors = this.recipients();
    const actor = drop ? drop.actor : actors.find(a => (a.uuid ?? a.id) === key);
    const lines = drop ? this.cartLines().filter(line => line.uuid === drop.uuid) : this.cartLines({checkedOnly:true});
    if (!actor?.isOwner || !actor.inventory?.add) {
      ui.notifications.error(t('INVALID_ACTOR'));
      return [];
    }
    if (!lines.length) return [];
    this.cartBusy = true;
    try {
      this.renderCart();
      const {total, created} = await transferCartLines(actor, lines, {free, container:drop?.container});
      for (const line of lines) this.cart.delete(line.uuid);
      this.updateCartCount();
      if (!this.cart.size) this.element.querySelector('.peb-cart').hidden = true;
      ui.notifications.info((free ? t('AddedFreeSuccess') : t('PurchaseSuccess')).replace('{count}', lines.length).replace('{price}', formatPrice(total)));
      return created;
    } catch (error) {
      const key = ['INVALID_ACTOR','EMPTY_CART','PRICE_MISSING','ITEM_LOAD_FAILED','NOT_ENOUGH_MONEY'].includes(error?.message) ? error.message : 'CHECKOUT_FAILED';
      ui.notifications.error(t(key));
      console.error(ID, error);
      return [];
    } finally {
      this.cartBusy = false;
      if (this.element?.querySelector('.peb-cart')) this.renderCart();
    }
  }

  filters() {
    const root = this.element;
    const multiNames = new Set(['type','category','rarity','trait','source','usage','skill','function','activation','bonusType']);
    return Object.fromEntries(['mode','query','minLevel','maxLevel','minPrice','maxPrice','type','category','rarity','trait','source','usage','skill','function','activation','bonusType','bonus','sort','sortDirection'].map(name => {
      if (multiNames.has(name)) return [name, [...root.querySelectorAll(`[name="${name}"]:checked`)].map(input => input.value)];
      return [name, root.querySelector(`[name="${name}"]`)?.value ?? ''];
    }));
  }

  updateMultiselectSummary(details) {
    const checked = [...details.querySelectorAll('input:checked')];
    const labels = checked.map(input => input.closest('label')?.querySelector('span')?.textContent?.trim()).filter(Boolean);
    const summary = details.querySelector('.peb-multiselect-value');
    summary.textContent = labels.length ? labels.join(', ') : t('All');
    summary.title = labels.join(', ');
  }

  setMultiselectOptions(name, values, {preserve = false} = {}) {
    const details = this.element.querySelector(`.peb-multiselect[data-filter-name="${name}"]`);
    if (!details) return;
    const selected = preserve ? new Set([...details.querySelectorAll('input:checked')].map(input => input.value)) : new Set();
    details.querySelector('.peb-multiselect-options').innerHTML = values.map(([value, label]) => `<label><input type="checkbox" name="${h(name)}" value="${h(value)}" ${selected.has(value) ? 'checked' : ''}><span>${h(label)}</span></label>`).join('');
    this.updateMultiselectSummary(details);
  }

  syncSlot() {
    const chip = this.element.querySelector('.peb-slot-filter');
    chip.hidden = !this.slot;
    if (!this.slot) return;
    const label = english('EquipmentBrowser.Slots.' + this.slot);
    chip.querySelector('span').textContent = label.startsWith('EquipmentBrowser.') ? this.slot : label;
  }

  focusSlot(slot) {
    if (!this.slot && !slot) return;
    this.slot = slot;
    if (!this.rendered || !this.element?.querySelector('.peb-slot-filter')) return;
    this.syncSlot();
    if (!this.cartBusy) this.element.querySelector('.peb-cart').hidden = true;
    this.element.querySelector('.peb-filters').scrollTop = 0;
    this.element.querySelector('.peb-list').scrollTop = 0;
    this.selected = null;
    this.request++;
    this.element.querySelector('.peb-details').innerHTML = '<div class="peb-placeholder"><i class="fa-solid fa-store"></i><p>' + h(t('SelectItem')) + '</p></div>';
    this.resetFilters();
    this.setMode('equipment');
  }


  resetFilters() {
    const root = this.element;
    root.querySelectorAll('.peb-filters input[type="checkbox"]').forEach(input => { input.checked = false; });
    root.querySelectorAll('.peb-filters input:not([type="hidden"]):not([type="checkbox"])').forEach(input => { input.value = ''; });
    root.querySelectorAll('.peb-multiselect').forEach(details => { details.open = false; this.updateMultiselectSummary(details); });
    root.querySelector('.peb-secondary-filters').open = false;
  }

  setMode(mode) {
    if (mode === 'consumable' && this.slot && !['L', 'R'].includes(this.slot)) {
      this.slot = '';
      this.syncSlot();
    }
    const root = this.element;
    root.querySelector('[name="mode"]').value = mode;
    root.querySelectorAll('[data-mode]').forEach(button => button.classList.toggle('active', button.dataset.mode === mode));
    root.querySelectorAll('[data-filter-mode]').forEach(section => { section.hidden = section.dataset.filterMode !== mode; });
    for (const section of root.querySelectorAll(`[data-filter-mode]:not([data-filter-mode="${mode}"])`)) {
      section.querySelectorAll('input[type="checkbox"]').forEach(input => { input.checked = false; });
      section.querySelectorAll('input:not([type="hidden"]):not([type="checkbox"])').forEach(input => { input.value = ''; });
      section.querySelectorAll('.peb-multiselect').forEach(details => { details.open = false; this.updateMultiselectSummary(details); });
    }
    this.populateFunctionOptions(mode);
    this.populateTraitOptions(mode);
    this.drawList();
  }

  populateFunctionOptions(_mode) {
    this.setMultiselectOptions('function', FUNCTION_OPTIONS.filter(([value]) => value).map(([value, key]) => [value, t(key)]));
  }

  async load(force = false) {
    this.loading = true;
    if (force) clearIndex();
    const count = this.element.querySelector('.peb-count');
    try {
      this.entries = await buildIndex(progress => {
        const phase = progress.phase === 'packs' ? t('LoadingPacks') : t('Analyzing');
        count.textContent = `${phase} ${progress.current} / ${progress.total}`;
      });
      for (const entry of this.entries) {
        if (entry.functionalSearchIndexed) continue;
        entry.search += ` ${entry.facets.map(facetLabel).join(' ')}`;
        entry.functionalSearchIndexed = true;
      }
      this.loading = false;
      this.populateDynamicFilters();
      this.drawList();
    } catch (error) {
      console.error(`${ID} |`, error);
      count.textContent = t('LoadError');
      ui.notifications.error(`${t('LoadError')} ${error?.message ?? ''}`.trim());
    }
  }

  async reload() { await this.load(true); }

  populateDynamicFilters() {
    this.populateTraitOptions(this.element.querySelector('[name="mode"]').value);
    const preferredTypes = ['equipment','weapon','armor','shield','ammo','backpack','treasure','kit','book','container'];
    const presentTypes = new Set(this.entries.filter(entry => entry.type !== 'consumable').map(entry => entry.type));
    const types = [...presentTypes].sort((a, b) => {
      const aIndex = preferredTypes.indexOf(a); const bIndex = preferredTypes.indexOf(b);
      return (aIndex < 0 ? 999 : aIndex) - (bIndex < 0 ? 999 : bIndex) || typeLabel(a).localeCompare(typeLabel(b), game.i18n.lang);
    });
    this.setMultiselectOptions('type', types.map(type => [type, typeLabel(type)]));
    const sources = [...new Set(this.entries.map(entry => entry.publication).filter(Boolean))].sort((a, b) => a.localeCompare(b, game.i18n.lang));
    this.setMultiselectOptions('source', sources.map(source => [source, source]));
    const categories = [...new Set(this.entries.filter(entry => entry.type === 'consumable').map(entry => entry.category).filter(Boolean))];
    this.setMultiselectOptions('category', categories.map(category => {
      const key = CONFIG.PF2E.consumableCategories?.[category];
      return [category, key ? loc(key) : category];
    }).sort((a, b) => a[1].localeCompare(b[1], game.i18n.lang)));
  }

  populateTraitOptions(mode) {
    const traitSelect = this.element.querySelector('.peb-multiselect[data-filter-name="trait"]');
    if (!traitSelect) return;
    const traits = new Map();
    const entries = this.entries.filter(entry => mode === 'consumable' ? entry.type === 'consumable' : entry.type !== 'consumable');
    for (const entry of entries) entry.traits.forEach((trait, index) => traits.set(trait, entry.traitLabels[index] ?? trait));
    this.setMultiselectOptions('trait', [...traits].sort((a, b) => a[1].localeCompare(b[1], game.i18n.lang)));
  }

  drawList() {
    if (this.loading) return;
    this.filteredEntries = filterEntries(this.entries, {...this.filters(), slot: this.slot});
    this.resultLimit = RESULT_PAGE_SIZE;
    this.renderList();
  }

  renderList() {
    const list = this.element.querySelector('.peb-list');
    const entries = this.filteredEntries;
    const visible = entries.slice(0, this.resultLimit);
    this.element.querySelector('.peb-count').textContent = `${visible.length} / ${entries.length}`;
    list.innerHTML = entries.length ? visible.map(entry => `<article class="peb-row" data-uuid="${h(entry.uuid)}" data-rarity="${h(entry.rarity)}" draggable="true" tabindex="0"><button type="button" class="peb-row-add" data-tooltip="${h(t('AddToCart'))}" aria-label="${h(t('AddToCart'))}"><i class="fa-solid fa-cart-plus"></i></button>
      <img src="${h(entry.img)}" alt=""><div class="peb-row-main"><strong>${h(entry.name)}</strong><span>${h(typeLabel(entry.type))} · ${h(t('Level'))} ${h(entry.level)} · <b>${formatPriceHTML(entry.priceInCopper)}</b></span><p></p></div>
      <div class="peb-row-tags">${entry.facets.slice(0, 4).map(facet => `<span>${h(facetLabel(facet))}</span>`).join('')}</div></article>`).join('')
      + (visible.length < entries.length ? `<button type="button" class="peb-more">${h(t('ShowMore'))} (${entries.length - visible.length})</button>` : '')
      : `<div class="peb-empty"><i class="fa-solid fa-magnifying-glass"></i><p>${h(t('NoResults'))}</p></div>`;
    this.markSelection();
  }

  markSelection() {
    this.element.querySelectorAll('[data-uuid]').forEach(row => row.classList.toggle('selected', row.dataset.uuid === this.selected?.uuid));
  }

  clearRowExcerpts() {
    this.element.querySelectorAll('.peb-row-main p').forEach(excerpt => { excerpt.textContent = ''; });
  }

  async drawDetails() {
    const request = ++this.request;
    const entry = this.selected;
    const panel = this.element.querySelector('.peb-details');
    if (!entry) return;
    const hasOriginalName = entry.originalName && entry.originalName !== entry.name;
    const functions = entry.facets.length ? `<section class="peb-detected-functions"><h3>${h(t('DetectedFunctions'))}</h3><div class="peb-functions">${entry.facets.map(facet => `<span class="${entry.sources[facet] === 'description' ? 'inferred' : ''}" data-tooltip="${h(t(entry.sources[facet] === 'description' ? 'FromDescription' : 'FromRules'))}">${h(facetLabel(facet))}</span>`).join('')}</div></section>` : '';
    panel.innerHTML = `<div class="peb-detail-head" draggable="true" data-detail-uuid="${h(entry.uuid)}"><img src="${h(entry.img)}" alt=""><div><span>${h(typeLabel(entry.type))}</span><h2>${h(entry.name)}</h2><p class="peb-original-name" ${hasOriginalName ? '' : 'hidden'}>${h(t('OriginalName'))}: <b>${h(entry.originalName)}</b></p><p>${h(entry.publication)}</p></div></div>
      <div class="peb-stats"><div><span>${h(t('Level'))}</span><strong>${h(entry.level)}</strong></div><div><span>${h(t('Price'))}</span><strong>${formatPriceHTML(entry.priceInCopper)}</strong></div><div class="peb-rarity" data-rarity="${h(entry.rarity)}"><span>${h(t('Rarity'))}</span><strong>${h(rarityLabel(entry.rarity))}</strong></div></div>
      <div class="peb-traits">${entry.traitLabels.map(trait => `<span>${h(trait)}</span>`).join('')}</div>
      ${functions}
      ${entry.spells.length ? `<p class="peb-spells"><b>${h(t('GrantedSpell'))}:</b> ${entry.spells.map(h).join(', ')}</p>` : ''}
      <h3>${h(t('Description'))}</h3><div class="peb-description">${h(t('Loading'))}</div>
      <div class="peb-detail-actions"><button type="button" class="peb-add-detail"><i class="fa-solid fa-cart-plus"></i> ${h(t('AddToCart'))}</button><button type="button" class="peb-open"><i class="fa-solid fa-up-right-from-square"></i> ${h(t('OpenItem'))}</button></div>`;
    panel.querySelector('.peb-add-detail').addEventListener('click', () => this.addToCart(entry));
    panel.querySelector('.peb-open').addEventListener('click', async () => (await fromUuid(entry.uuid))?.sheet?.render(true));
    try {
      // Babele translates full compendium documents on demand, while getIndex may only
      // contain a translated name and the original English description.
      const document = await fromUuid(entry.uuid);
      entry.originalName ||= document?.originalName ?? '';
      const localizedDescription = repairDescription(document?.system?.description?.value ?? entry.description);
      entry.description = localizedDescription;
      const enriched = await foundry.applications.ux.TextEditor.implementation.enrichHTML(localizedDescription, {async: true});
      entry.excerpt = plainText(enriched).slice(0, 240);
      entry.search += ` ${entry.excerpt}`;
      if (request === this.request && panel.isConnected) {
        const originalName = panel.querySelector('.peb-original-name');
        if (entry.originalName && entry.originalName !== entry.name) {
          originalName.hidden = false;
          originalName.innerHTML = `${h(t('OriginalName'))}: <b>${h(entry.originalName)}</b>`;
        }
        this.clearRowExcerpts();
        const row = [...this.element.querySelectorAll('[data-uuid]')].find(element => element.dataset.uuid === entry.uuid);
        const excerpt = row?.querySelector('.peb-row-main p');
        if (excerpt) excerpt.textContent = entry.excerpt || t('NoDescription');
        panel.querySelector('.peb-description').innerHTML = enriched || h(t('NoDescription'));
      }
    } catch (error) {
      if (request === this.request && panel.isConnected) panel.querySelector('.peb-description').textContent = t('DescriptionError');
    }
  }
}
