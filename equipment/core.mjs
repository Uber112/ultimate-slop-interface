export const PHYSICAL_TYPES = new Set([
  'ammo', 'armor', 'backpack', 'book', 'consumable', 'container', 'equipment', 'shield', 'treasure', 'weapon', 'kit'
]);

export const SKILLS = [
  'acrobatics', 'arcana', 'athletics', 'crafting', 'deception', 'diplomacy', 'intimidation', 'medicine',
  'nature', 'occultism', 'performance', 'religion', 'society', 'stealth', 'survival', 'thievery'
];

const SKILL_ALIASES = {
  acr: 'acrobatics', arc: 'arcana', ath: 'athletics', cra: 'crafting', dec: 'deception', dip: 'diplomacy',
  itm: 'intimidation', med: 'medicine', nat: 'nature', occ: 'occultism', prf: 'performance', rel: 'religion',
  soc: 'society', ste: 'stealth', sur: 'survival', thi: 'thievery'
};

export function escapeHTML(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[char]));
}

export function normalize(value = '') {
  return String(value).normalize('NFKC').toLocaleLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
}

export function plainText(html = '') {
  return String(html)
    .replace(/@\w+\[[^\]]*\]\{([^}]+)\}/g, '$1')
    .replace(/@\w+\[[^\]]*\]/g, '')
    .replace(/<\/(p|div|li|h[1-6]|tr|hr)>/gi, ' ')
    .replace(/<br\s*\/?\s*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#(?:39|x27);/gi, "'")
    .replace(/\s+/g, ' ').trim();
}

export function stripHTML(html = '') {
  return normalize(plainText(html));
}

export function coinsToCopper(value) {
  if (!value || typeof value !== 'object') return null;
  return Math.round(Number(value.pp ?? 0) * 1000 + Number(value.gp ?? 0) * 100 + Number(value.sp ?? 0) * 10 + Number(value.cp ?? 0));
}

function values(value) {
  return Array.isArray(value) ? value : value === undefined || value === null ? [] : [value];
}

function numericValue(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && /^[-+]?\d+(?:\.\d+)?$/.test(value.trim())) return Number(value);
  return null;
}

function addFacet(result, facet, source = 'rule') {
  if (!facet) return;
  result.facets.add(facet);
  result.sources.set(facet, result.sources.get(facet) === 'rule' ? 'rule' : source);
}

function targetFacets(selector) {
  const raw = normalize(selector).replace(/_/g, '-');
  const selectorSkill = SKILL_ALIASES[raw] ?? raw;
  if (SKILLS.includes(selectorSkill)) return [`skill:${selectorSkill}`];
  if (raw === 'skill-check') return ['skill:any'];
  if (raw === 'perception' || raw === 'perception-check' || raw === 'perception-dc') return ['perception'];
  if (raw === 'ac') return ['defense:ac'];
  if (raw === 'fortitude' || raw === 'reflex' || raw === 'will') return [`save:${raw}`];
  if (raw === 'saving-throw') return ['save:any'];
  if (raw === 'hp' || raw === 'hp-per-level') return ['hp'];
  if (raw === 'temp-hp') return ['temp-hp'];
  if (raw.includes('attack')) return ['attack'];
  if (raw.includes('damage')) return ['damage'];
  const speed = /^(land|fly|swim|climb|burrow)(?:-speed)?$/.exec(raw);
  if (speed) return [`speed:${speed[1]}`];
  if (raw === 'all-speeds' || raw === 'speed') return ['speed:any'];
  return [];
}

function classifyRule(rule, result, source) {
  if (!rule || typeof rule !== 'object') return;
  const key = String(rule.key ?? '').split('.').at(-1);
  const selectors = [...values(rule.selector), ...values(rule.selectors)];
  const targets = [...new Set(selectors.flatMap(targetFacets))];
  for (const target of targets) addFacet(result, target, source);

  if (['FlatModifier', 'AdjustModifier', 'ActiveEffectLike'].includes(key)) {
    const amount = numericValue(rule.value);
    const type = typeof rule.type === 'string' ? rule.type : '';
    for (const target of targets) result.bonuses.push({target, amount, type, conditional: Boolean(rule.predicate), source});
    if (key === 'ActiveEffectLike') {
      const path = normalize(rule.path);
      const speed = /movement\.speeds\.(land|fly|swim|climb|burrow)/.exec(path)?.[1];
      if (speed) addFacet(result, `speed:${speed}`, source);
      if (path.includes('attributes.hp')) addFacet(result, 'hp', source);
    }
  }

  if (key === 'DamageDice') {
    addFacet(result, 'damage', source);
    for (const type of values(rule.damageType)) addFacet(result, `damage:${type}`, source);
  } else if (key === 'Resistance' || key === 'Weakness' || key === 'Immunity') {
    const prefix = key.toLowerCase();
    addFacet(result, prefix, source);
    for (const type of values(rule.type)) addFacet(result, `${prefix}:${type}`, source);
  } else if (key === 'BaseSpeed') {
    for (const selector of selectors) addFacet(result, `speed:${selector}`, source);
  } else if (key === 'TempHP') {
    addFacet(result, 'temp-hp', source);
  } else if (key === 'Sense') {
    addFacet(result, 'sense', source);
    for (const selector of selectors) addFacet(result, `sense:${selector}`, source);
  }

  const grantedUuid = key === 'GrantItem' && typeof rule.uuid === 'string' ? rule.uuid : null;
  if (grantedUuid) result.grants.add(grantedUuid);
}

function analyzeActivation(html, result) {
  const source = String(html ?? '');
  const marker = /<(?:strong|b)[^>]*>\s*(?:activate|activation|активац(?:ия|ии|ию)|активировать)\s*<\/(?:strong|b)>/i;
  const match = marker.exec(source);
  if (!match) return;
  addFacet(result, 'activation', 'description');
  const tail = source.slice(match.index, match.index + 600);
  const glyph = /class=["'][^"']*action-glyph[^"']*["'][^>]*>\s*([123RFA])\s*</i.exec(tail)?.[1]?.toUpperCase();
  const wordAction = /\b(reaction|реакци[яи])\b/i.test(stripHTML(tail)) ? 'R'
    : /\b(free action|свободн\w+ действ)/i.test(stripHTML(tail)) ? 'F' : null;
  const action = glyph ?? wordAction;
  if (action) {
    const value = action === 'R' ? 'reaction' : action === 'F' || action === 'A' ? 'free' : action;
    addFacet(result, `activation:${value}`, 'description');
    result.activation = value;
  }
}

function analyzeSpellLinks(html, result) {
  const source = String(html ?? '');
  const pattern = /@UUID\[Compendium\.(?:pf2e\.)?spells-srd\.Item\.([^\]]+)\](?:\{([^}]+)\})?/gi;
  for (const match of source.matchAll(pattern)) {
    addFacet(result, 'spell', 'description');
    const name = (match[2] || match[1]).trim();
    if (name) result.spells.add(name);
  }
}

export function analyzeItem(item, linkedRules = []) {
  const result = {facets: new Set(), sources: new Map(), bonuses: [], grants: new Set(), spells: new Set(), activation: null};
  for (const rule of item.system?.rules ?? []) classifyRule(rule, result, 'rule');
  for (const rule of linkedRules) classifyRule(rule, result, 'linked');
  for (const subitem of item.system?.subitems ?? []) {
    for (const rule of subitem.system?.rules ?? []) classifyRule(rule, result, 'rule');
    const actionType = subitem.system?.actionType?.value;
    if (subitem.type === 'action' && actionType && actionType !== 'passive') {
      addFacet(result, 'activation', 'rule');
      const action = actionType === 'action' ? String(subitem.system?.actions?.value ?? 1)
        : actionType === 'reaction' ? 'reaction' : 'free';
      addFacet(result, `activation:${action}`, 'rule');
      result.activation ??= action;
    }
    analyzeSpellLinks(subitem.system?.description?.value ?? '', result);
  }
  const description = item.system?.description?.value ?? '';
  analyzeActivation(description, result);
  analyzeSpellLinks(description, result);
  return {
    facets: [...result.facets],
    sources: Object.fromEntries(result.sources),
    bonuses: result.bonuses,
    grants: [...result.grants],
    spells: [...result.spells],
    activation: result.activation
  };
}

// Match PF2e compendium usage slugs before the full document is prepared.
export function fitsShopSlot(entry, slot) {
  if (!slot) return true;
  if (slot === 'magic') return entry.traits.includes('invested');
  if (slot === 'armor') return entry.type === 'armor';
  const usage = entry.usage ?? '';
  if (slot === 'L' || slot === 'R') {
    return ['weapon', 'shield', 'consumable'].includes(entry.type) || usage.startsWith('held');
  }
  if (entry.type === 'armor' || !usage.startsWith('worn')) return false;
  const place = usage.slice(4);
  const aliases = {cape: 'cloak', cap: 'headwear', boots: 'shoes', sandles: 'shoes', footwear: 'shoes', eyeglasses: 'eyepiece'};
  return (aliases[place] ?? place) === slot;
}

export function filterEntries(entries, filters = {}) {
  const selected = value => (Array.isArray(value) ? value : value ? [value] : []).filter(Boolean);
  const matchesAny = (value, predicate) => {
    const choices = selected(value);
    return choices.length === 0 || choices.some(predicate);
  };
  const facetMatches = (entry, facet) => {
    if (facet === 'save:any') return entry.facets.some(value => value.startsWith('save:'));
    if (facet === 'speed:any') return entry.facets.some(value => value.startsWith('speed:'));
    return entry.facets.includes(facet);
  };
  const words = normalize(filters.query).split(/\s+/).filter(Boolean);
  const numberOrNull = value => value === '' || value === undefined ? null : Number(value);
  const minLevel = numberOrNull(filters.minLevel);
  const maxLevel = numberOrNull(filters.maxLevel ?? filters.level);
  const minPriceValue = numberOrNull(filters.minPrice);
  const maxPriceValue = numberOrNull(filters.maxPrice ?? filters.price);
  const minPrice = minPriceValue === null ? null : Math.round(minPriceValue * 100);
  const maxPrice = maxPriceValue === null ? null : Math.round(maxPriceValue * 100);
  const minBonus = filters.bonus === '' || filters.bonus === undefined ? null : Number(filters.bonus);
  const filtered = entries.filter(entry => {
    if (!fitsShopSlot(entry, filters.slot)) return false;
    if (!words.every(word => normalize(entry.search).includes(word))) return false;
    if (filters.mode === 'equipment' && entry.type === 'consumable') return false;
    if (filters.mode === 'consumable' && entry.type !== 'consumable') return false;
    if (!matchesAny(filters.type, value => entry.type === value)) return false;
    if (!matchesAny(filters.category, value => entry.category === value)) return false;
    if (!matchesAny(filters.rarity, value => entry.rarity === value)) return false;
    if (!matchesAny(filters.trait, value => entry.traits.includes(value))) return false;
    if (!matchesAny(filters.source, value => entry.publication === value)) return false;
    if (!matchesAny(filters.usage, value => value === 'invested' ? entry.traits.includes('invested') : entry.usage.startsWith(value))) return false;
    if (minLevel !== null && (!Number.isFinite(minLevel) || entry.level < minLevel)) return false;
    if (maxLevel !== null && (!Number.isFinite(maxLevel) || entry.level > maxLevel)) return false;
    if (minPrice !== null && (!Number.isFinite(minPrice) || entry.priceInCopper === null || entry.priceInCopper < minPrice)) return false;
    if (maxPrice !== null && (!Number.isFinite(maxPrice) || entry.priceInCopper === null || entry.priceInCopper > maxPrice)) return false;
    const skills = selected(filters.skill);
    const functions = selected(filters.function);
    if (skills.length && !skills.some(skill => entry.facets.includes(`skill:${skill}`))) return false;
    if (functions.length && !functions.some(facet => facetMatches(entry, facet))) return false;
    if (!matchesAny(filters.activation, value => entry.facets.includes(`activation:${value}`))) return false;
    const targets = [...skills.map(skill => `skill:${skill}`), ...functions];
    const scopedBonuses = targets.length
      ? entry.bonuses.filter(bonus => targets.some(target => target === bonus.target
        || (target === 'save:any' && bonus.target.startsWith('save:'))
        || (target === 'speed:any' && bonus.target.startsWith('speed:')))) : entry.bonuses;
    if (!matchesAny(filters.bonusType, value => scopedBonuses.some(bonus => bonus.type === value))) return false;
    if (minBonus !== null && !scopedBonuses.some(bonus => bonus.amount !== null && bonus.amount >= minBonus)) return false;
    return true;
  });
  const sort = filters.sort || 'level';
  const direction = filters.sortDirection === 'desc' ? -1 : 1;
  return filtered.sort((a, b) => {
    if (sort === 'name') return direction * a.name.localeCompare(b.name);
    const key = sort === 'price' ? 'priceInCopper' : 'level';
    if (a[key] === null || a[key] === undefined) return 1;
    if (b[key] === null || b[key] === undefined) return -1;
    return direction * (a[key] - b[key]) || a.name.localeCompare(b.name);
  });
}
