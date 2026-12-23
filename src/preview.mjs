const protocol = 'tasc.sync-preview/0';
const actions = new Set(['pull', 'push', 'conflict', 'unchanged', 'unknown']);
const token = value => typeof value === 'string' && /^[a-zA-Z0-9._-]{1,64}$/.test(value);

export function request(inventory) {
  if (!Array.isArray(inventory)) throw new Error('Expected an inventory array');
  const seen = new Set();
  const items = inventory.map(({ id, base, revision }) => {
    if (![id, base, revision].every(token) || seen.has(id)) {
      throw new Error('Invalid or duplicate inventory item');
    }
    seen.add(id);
    // Keep local metadata and document content out of the request.
    return { id, base, revision };
  });
  return { protocol, items };
}

export function preview(inventory, response) {
  const { items } = request(inventory);
  if (response?.protocol !== protocol || !Array.isArray(response.items) ||
      response.items.length !== items.length) {
    throw new Error('Incompatible preview response');
  }
  return items.map(({ id }, index) => {
    const item = response.items[index];
    if (item?.id !== id || !actions.has(item.action)) {
      throw new Error('Unexpected item or action');
    }
    return { id, action: item.action };
  });
}
