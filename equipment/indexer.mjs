import {english} from '../english.mjs';
import {PHYSICAL_TYPES, analyzeItem, coinsToCopper, plainText, stripHTML} from './core.mjs';

const INDEX_FIELDS = [
  'img', 'type', 'system.slug', 'system.level.value', 'system.price.value', 'system.traits',
  'system.publication', 'system.source', 'system.category', 'system.usage.value', 'system.description.value', 'system.rules', 'system.subitems'
];
const SUPPORT_FIELDS = ['system.rules', 'system.description.value', 'system.slug'];
let cache;

function packIdFromUuid(uuid) {
  const match = /^Compendium\.((?:[^.]+\.)?[^.]+)\.Item\./.exec(uuid);
  return match?.[1] ?? null;
}

function documentIdFromUuid(uuid) {
  return String(uuid).split('.').at(-1);
}

function linkedSupportUuids(item) {
  const linked = new Set();
  const systems = [item.system, ...(item.system?.subitems ?? []).map(subitem => subitem.system)].filter(Boolean);
  for (const system of systems) {
    for (const rule of system.rules ?? []) {
      if (String(rule.key ?? '').split('.').at(-1) === 'GrantItem' && typeof rule.uuid === 'string') linked.add(rule.uuid);
    }
    const description = String(system.description?.value ?? '');
    for (const match of description.matchAll(/@UUID\[([^\]]+)\]/gi)) {
      if (packIdFromUuid(match[1])) linked.add(match[1]);
    }
  }
  return [...linked];
}

function selectedPacks() {
  const all = game.settings.get('ultimate-slop-interface', 'includeAllPacks');
  const packs = Array.isArray(game.packs?.contents) ? game.packs.contents
    : typeof game.packs?.values === 'function' ? Array.from(game.packs.values())
    : Array.from(game.packs ?? []).map(entry => Array.isArray(entry) ? entry[1] : entry);
  return packs.filter(pack => pack?.documentName === 'Item'
    && (all || pack.collection === 'pf2e.equipment-srd'));
}

async function loadSupportRules(items) {
  const grants = items.flatMap(linkedSupportUuids);
  const packs = new Set(grants.map(packIdFromUuid).filter(Boolean));
  const documents = new Map();
  await Promise.all([...packs].map(async packId => {
    const pack = game.packs.get(packId);
    if (!pack) return;
    try {
      const index = await pack.getIndex({fields: SUPPORT_FIELDS});
      for (const doc of index) documents.set(`Compendium.${packId}.Item.${doc._id}`, doc);
    } catch (error) {
      console.warn('pf2e-equipment-browser | Could not index linked-effect pack', packId, error);
    }
  }));
  return documents;
}

function localizedTrait(slug) {
  const configs = [CONFIG.PF2E.equipmentTraits, CONFIG.PF2E.weaponTraits, CONFIG.PF2E.armorTraits,
    CONFIG.PF2E.consumableTraits, CONFIG.PF2E.shieldTraits];
  const key = configs.find(config => config?.[slug])?.[slug];
  return key ? english(key) : slug;
}

function buildEntry(item, pack, support) {
  const rules = [];
  for (const uuid of linkedSupportUuids(item)) rules.push(...(support.get(uuid)?.system?.rules ?? []));
  const analysis = analyzeItem(item, rules);
  const system = item.system ?? {};
  const traits = system.traits?.value ?? [];
  const description = system.description?.value ?? '';
  const translatedNameOnly = game.i18n.lang !== 'en' && item.originalName && item.originalName !== item.name;
  const publication = system.publication?.title ?? system.source?.value ?? pack.metadata?.label ?? '';
  const uuid = item.uuid ?? `Compendium.${pack.collection}.Item.${item._id}`;
  return {
    uuid, pack: pack.collection, id: item._id, name: item.originalName || item.flags?.babele?.originalName || item.name, originalName: '', img: item.img,
    type: item.type, category: system.category ?? '', level: Number(system.level?.value ?? 0), priceInCopper: coinsToCopper(system.price?.value),
    rarity: system.traits?.rarity ?? 'common', traits, traitLabels: traits.map(localizedTrait),
    usage: system.usage?.value ?? '', publication, description,
    excerpt: translatedNameOnly ? '' : plainText(description).slice(0, 240), ...analysis,
    search: [item.name, item.originalName, publication, traits.join(' '), traits.map(localizedTrait).join(' '),
      stripHTML(description), analysis.spells.join(' ')].filter(Boolean).join(' ')
  };
}

export async function buildIndex(onProgress = () => {}) {
  if (cache) return cache;
  cache = (async () => {
    const packs = selectedPacks();
    const loaded = [];
    for (let index = 0; index < packs.length; index += 1) {
      const pack = packs[index];
      onProgress({phase: 'packs', current: index + 1, total: packs.length, label: pack.metadata?.label ?? pack.collection});
      try {
        const entries = await pack.getIndex({fields: INDEX_FIELDS});
        for (const item of entries) if (PHYSICAL_TYPES.has(item.type)) loaded.push({item, pack});
      } catch (error) {
        console.warn('pf2e-equipment-browser | Could not index pack', pack.collection, error);
      }
    }
    onProgress({phase: 'analysis', current: 0, total: loaded.length, label: ''});
    const support = await loadSupportRules(loaded.map(entry => entry.item));
    const result = [];
    for (let index = 0; index < loaded.length; index += 1) {
      const {item, pack} = loaded[index];
      try {
        result.push(buildEntry(item, pack, support));
      } catch (error) {
        console.warn('pf2e-equipment-browser | Could not analyze item', item?.name ?? item?._id, error);
      }
      if (index % 100 === 0) {
        onProgress({phase: 'analysis', current: index, total: loaded.length, label: item.name});
        await new Promise(resolve => setTimeout(resolve, 0));
      }
    }
    return result.sort((a, b) => a.level - b.level || a.name.localeCompare(b.name, game.i18n.lang));
  })().catch(error => { cache = undefined; throw error; });
  return cache;
}

export function clearIndex() { cache = undefined; }
