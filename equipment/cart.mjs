export function eligibleInventoryActors() {
  const actors = game.actors?.contents ?? Array.from(game.actors ?? []);
  return actors.filter(actor => actor?.isOwner && typeof actor.inventory?.add === 'function');
}

export function defaultInventoryActor(actors = eligibleInventoryActors()) {
  const controlled = typeof canvas === 'undefined' ? null
    : canvas?.tokens?.controlled?.map(token => token.actor).find(actor => actors.includes(actor));
  return controlled ?? actors.find(actor => actor.isOfType?.('character')) ?? actors[0] ?? null;
}

export function cartTotal(lines) {
  return lines.reduce((total, line) => total + (line.priceInCopper ?? 0) * line.quantity, 0);
}

export async function transferCartLines(actor, lines, {free = false, container = null, resolveUuid = fromUuid} = {}) {
  if (!actor?.isOwner || typeof actor.inventory?.add !== 'function') throw new Error('INVALID_ACTOR');
  if (!lines.length) throw new Error('EMPTY_CART');
  if (!free && lines.some(line => line.priceInCopper === null)) throw new Error('PRICE_MISSING');

  const documents = await Promise.all(lines.map(line => resolveUuid(line.uuid)));
  if (documents.some(document => !document?.toObject)) throw new Error('ITEM_LOAD_FAILED');
  const sources = documents.map((document, index) => {
    const source = document.toObject();
    source.system ??= {};
    if (container && source.system.equipped) source.system.equipped.carryType = 'stowed';
    source.system.quantity = Math.max(1, Math.trunc(lines[index].quantity));
    return source;
  });
  const total = free ? 0 : cartTotal(lines);
  let paid = false;
  try {
    if (total > 0) {
      paid = await actor.inventory.removeCurrency({cp: total}, {byValue: true});
      if (!paid) throw new Error('NOT_ENOUGH_MONEY');
    }
    const created = await actor.inventory.add(sources, {stack: true, container});
    return {created, total};
  } catch (error) {
    if (paid && total > 0) {
      try { await actor.inventory.addCurrency({cp: total}); }
      catch (refundError) { console.error('pf2e-equipment-browser | Failed to refund currency', refundError); }
    }
    throw error;
  }
}
