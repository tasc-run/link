const protocol = 'tasc.sync-preview/0';
const actions = ['pull', 'push', 'conflict', 'unchanged', 'unknown'] as const;
type Action = typeof actions[number];
type LocalRevision = { id: string; base: string; revision: string };
const token = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-zA-Z0-9._-]{1,64}$/.test(value);

export function request(inventory: unknown) {
  if (!Array.isArray(inventory)) throw new Error('Expected an inventory array');
  const seen = new Set<string>();
  const items = inventory.map((item): LocalRevision => {
    if (!token(item?.id) || !token(item.base) || !token(item.revision) || seen.has(item.id)) {
      throw new Error('Invalid or duplicate inventory item');
    }
    seen.add(item.id);
    // Keep local metadata and document content out of the request.
    return { id: item.id, base: item.base, revision: item.revision };
  });
  return { protocol, items };
}

export function preview(inventory: unknown, response: unknown): { id: string; action: Action }[] {
  const { items } = request(inventory);
  if (!response || typeof response !== 'object' ||
      !('protocol' in response) || response.protocol !== protocol ||
      !('items' in response) || !Array.isArray(response.items) ||
      response.items.length !== items.length) {
    throw new Error('Incompatible preview response');
  }
  const result = response.items;
  return items.map(({ id }, index) => {
    const item = result[index];
    const action = actions.find(value => value === item?.action);
    if (item?.id !== id || !action) {
      throw new Error('Unexpected item or action');
    }
    return { id, action };
  });
}
