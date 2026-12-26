// SPDX-License-Identifier: Apache-2.0
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFindOwner, sealWitness } from '../src/find.ts';

const fix = { latE5: -1234567, lonE5: 9876543, accuracyM: 18 };
const approximate = { latE5: 1234500, lonE5: -9876500, accuracyM: 700 };

test('only the owner can read a device fix, once, inside the ticket window', async () => {
  const owner = await createFindOwner();
  const other = await createFindOwner();
  const ticket = await owner.issue(20);
  assert.match(ticket.id, /^[0-9a-f]{32}$/);
  assert.match(ticket.publicKey, /^04[0-9a-f]{128}$/);
  assert.deepEqual(Object.keys(JSON.parse(JSON.stringify(ticket))).sort(), ['id', 'publicKey']);
  const next = await owner.issue(20);
  assert.notEqual(ticket.id, next.id);
  assert.notEqual(ticket.publicKey, next.publicKey);
  const packet = await ticket.seal(fix);
  assert.equal(packet.length, 120);
  assert.equal(packet.slice(0, 36), ticket.id + '0101');
  assert.match(packet, /^[0-9a-f]+$/);
  await assert.rejects(ticket.seal(fix));
  assert.equal(await other.open(packet, 20), null);
  assert.equal(await owner.open(packet, 19), null);
  assert.deepEqual(await owner.open(packet, 919), { kind: 'device', fix, at: 20 });
  assert.equal(await owner.open(packet, 919), null);
  assert.equal(await owner.open(await next.seal(fix), 920), null);
});

test('a witness uses just the public beacon and never supplies a device fix', async () => {
  const owner = await createFindOwner();
  const { id, publicKey } = await owner.issue(100);
  const packet = await sealWitness({ id, publicKey }, approximate, 110);
  assert.equal(packet.length, 250);
  assert.equal(packet.slice(0, 36), id + '0102');
  const second = await sealWitness({ id, publicKey }, approximate, 110);
  assert.notEqual(packet.slice(60, 190), second.slice(60, 190));
  assert.equal(await owner.open(packet, 109), null);
  const early = await sealWitness({ id, publicKey }, approximate, 99);
  assert.equal(await owner.open(early, 120), null);
  assert.deepEqual(await owner.open(packet, 120), { kind: 'witness', fix: approximate, at: 110 });
  assert.equal(await owner.open(second, 120), null);
  const late = await owner.issue(100);
  assert.equal(await owner.open(await sealWitness(late, approximate, 999), 1000), null);
});

test('malformed, changed and misaddressed deliveries leave the genuine report usable', async () => {
  const owner = await createFindOwner();
  const other = await owner.issue(0);
  for (const kind of ['device', 'witness']) {
    const ticket = await owner.issue(0);
    const packet = kind === 'device' ? await ticket.seal(fix) : await sealWitness(ticket, fix, 0);
    for (const i of [0, 32, 34, 36, 59, 60, packet.length - 33, packet.length - 1]) {
      const altered = packet.slice(0, i) + (packet[i] === '0' ? '1' : '0') + packet.slice(i + 1);
      assert.equal(await owner.open(altered, 0), null);
    }
    for (const invalid of ['', packet.slice(2), packet + '00', packet.toUpperCase(),
      other.id + packet.slice(32), packet.slice(0, -1) + 'x', packet.slice(0, -1) + '\n']) {
      assert.equal(await owner.open(invalid, 0), null);
    }
    assert.deepEqual(await owner.open(packet, 0), { kind, fix, at: 0 });
  }
});

test('times, coordinates, accuracy, ids and public keys have strict bounds', async () => {
  const owner = await createFindOwner();
  const ticket = await owner.issue(0);
  for (const value of [-1, 0.1, NaN, Infinity, 2 ** 32]) {
    await assert.rejects(owner.issue(value));
    await assert.rejects(sealWitness(ticket, fix, value));
  }
  for (const change of [{ latE5: 9000001 }, { latE5: -9000001 }, { latE5: 0.1 },
    { lonE5: 18000001 }, { lonE5: -18000001 }, { lonE5: NaN }, { accuracyM: 0 },
    { accuracyM: 65536 }, { accuracyM: 0.5 }, { accuracyM: Infinity }]) {
    await assert.rejects(ticket.seal({ ...fix, ...change }));
    await assert.rejects(sealWitness(ticket, { ...fix, ...change }, 0));
  }
  for (const change of [{ id: '00' }, { publicKey: '04' }, { publicKey: '04' + '00'.repeat(64) }])
    await assert.rejects(sealWitness({ ...ticket, ...change }, fix, 0));
  const edge = { latE5: -9000000, lonE5: 18000000, accuracyM: 65535 };
  const packet = await ticket.seal(edge);
  for (const value of [-1, 0.1, NaN, Infinity, 2 ** 32]) assert.equal(await owner.open(packet, value), null);
  assert.deepEqual(await owner.open(packet, 0), { kind: 'device', fix: edge, at: 0 });
});

test('the outstanding ticket limit frees space after expiry, consumption and reset', async () => {
  const owner = await createFindOwner();
  const tickets = await Promise.all(Array.from({ length: 32 }, () => owner.issue(0)));
  await assert.rejects(owner.issue(899));
  const first = tickets[0];
  assert.ok(await owner.open(await first.seal(fix), 899));
  const next = await owner.issue(899);
  await assert.rejects(owner.issue(899));
  await owner.issue(900);
  await assert.rejects(tickets[1].seal(fix));
  owner.reset();
  await assert.rejects(next.seal(fix));
  await owner.issue(901);
});

test('concurrent sends, deliveries and reset cannot re-use an owner capability', async () => {
  const owner = await createFindOwner();
  const ticket = await owner.issue(0);
  const packet = ticket.seal(fix);
  await assert.rejects(ticket.seal(fix));
  const raw = await packet;
  const results = await Promise.all([owner.open(raw, 0), owner.open(raw, 0)]);
  assert.equal(results.filter(Boolean).length, 1);
  const pending = await owner.issue(1);
  const witness = await sealWitness(pending, approximate, 1);
  const reading = owner.open(witness, 1);
  const sending = pending.seal(fix);
  const issuing = owner.issue(1);
  owner.reset();
  await Promise.all([assert.rejects(issuing), assert.rejects(sending)]);
  assert.equal(await reading, null);
  assert.equal(await owner.open(witness, 1), null);
  await assert.rejects(pending.seal(fix));
});
