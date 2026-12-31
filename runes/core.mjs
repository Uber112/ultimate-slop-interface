export function escapeHTML(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[char]));
}

export function normalize(value = '') {
  return String(value).normalize('NFKC').toLocaleLowerCase().replace(/ё/g, 'е').trim();
}

export function slugCandidates(value) {
  const slug = value.replace(/[A-Z]/g, char => `-${char.toLowerCase()}`);
  const tier = slug.match(/^(greater|major|lesser|moderate|minor|true)-(.+)$/);
  return [...new Set([slug, tier ? `${tier[2]}-${tier[1]}` : slug])];
}

export function priceInGP(coins) {
  if (!coins || typeof coins !== 'object') return null;
  return Number(coins.pp ?? 0) * 10 + Number(coins.gp ?? 0) + Number(coins.sp ?? 0) / 10 + Number(coins.cp ?? 0) / 100;
}

export function filterRunes(entries, {query = '', level = '', price = '', rarity = '', sort = 'name'} = {}) {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  const result = entries.filter(entry => words.every(word => normalize(entry.search).includes(word))
    && (level === '' || (entry.level !== null && entry.level <= Number(level)))
    && (price === '' || (entry.price !== null && entry.price <= Number(price)))
    && (!rarity || entry.rarity === rarity));
  return result.sort((a, b) => {
    const difference = sort === 'level' || sort === 'price' ? (a[sort] ?? Infinity) - (b[sort] ?? Infinity) : 0;
    return difference || a.name.localeCompare(b.name);
  });
}

export function canChangeSlot(sheet, select) {
  const item = sheet.item ?? sheet.document;
  return Boolean(item?.isOwner && sheet.isEditable !== false && !item.isSpecific && select?.isConnected
    && !select.matches(':disabled') && !select.classList.contains('readonly'));
}

// Use the actual sheet control, so PF2e preserves adjusted runes and handles ABP,
// duplicate pruning, prepared data and form submission itself.
export function commitSelection(sheet, select, value, expectedValue) {
  if (!canChangeSlot(sheet, select) || select.value !== expectedValue) throw new Error('stale');
  const option = Array.from(select.options).find(option => option.value === value);
  if (!option || option.disabled) throw new Error('invalid');
  select.value = value;
  const EventClass = select.ownerDocument.defaultView.Event;
  select.dispatchEvent(new EventClass('change', {bubbles: true}));
}
