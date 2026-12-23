import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { request, preview } from '../src/preview.mjs';

const fixture = name => JSON.parse(readFileSync(new URL('../examples/' + name + '.json', import.meta.url)));
const inventory = fixture('inventory');
const response = fixture('response');

test('exports only the agreed metadata, in inventory order', () => {
  const local = inventory.map(item => ({ ...item, content: 'local only' }));
  assert.deepEqual(request(local), fixture('request'));
  assert.deepEqual(preview(local, response), response.items);
});

test('rejects duplicate IDs, missing baselines and unsafe identifiers', () => {
  assert.throws(() => request([inventory[0], inventory[0]]));
  assert.throws(() => request([{ id: 'notes', revision: 'n1' }]));
  assert.throws(() => request([{ ...inventory[0], id: 'a\nb' }]));
});

test('rejects incomplete, reordered, unrecognized or incompatible previews', () => {
  const { items } = response;
  assert.throws(() => preview(inventory, { ...response, items: items.slice(1) }));
  assert.throws(() => preview(inventory, { ...response, items: [...items].reverse() }));
  assert.throws(() => preview(inventory, { ...response, items: [{ id: 'calendar', action: 'delete' }, ...items.slice(1)] }));
  assert.throws(() => preview(inventory, { ...response, protocol: 'future' }));
});
