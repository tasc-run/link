import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { nearby } from '../src/nearby.ts';

const actions = [
  ['request', 'pending', /choose allow/i],
  ['scan', 'found', /found nearby/i],
  ['ring', 'ringing', /plays no sound/i],
  ['away', 'away', /is away/i],
  ['return', 'nearby', /nearby again/i],
  ['safety', 'alert', /separation alert/i],
] as const;

test('both simulated phones can submit only the six fixed loopback requests', async () => {
  for (const phone of ['1', '2']) {
    for (const [action, result, message] of actions) {
      let requests = 0;
      const output = await nearby([phone, action], async (url, init) => {
        requests++;
        assert.equal(url, 'http://127.0.0.1:4178/nearby');
        assert.equal(init?.method, 'POST');
        assert.equal(init?.redirect, 'error');
        assert.equal(init?.credentials, 'omit');
        assert.ok(init?.signal instanceof AbortSignal);
        assert.deepEqual(init.headers, {
          Origin: 'http://127.0.0.1:4178', 'X-Tasc-Console': '1', 'Content-Type': 'text/plain',
        });
        assert.equal(init.body, 'link-' + action + '-' + phone);
        return Response.json({ result }, { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
      });
      assert.equal(requests, 1);
      assert.match(output, message);
      await assert.rejects(nearby([phone, action], async () => Response.json({ result: 'unavailable' })), /Unavailable/);
    }
  }
});

test('rejects unknown phones, extra arguments and injected actions before sending', async () => {
  let requests = 0;
  for (const args of [[], ['1'], ['3', 'scan'], ['01', 'ring'], ['1', 'constructor'], ['2', '__proto__'],
    ['1', 'scan\n'], ['2', 'scan', '1'], ['1', '/input/frame'], ['1', 'http://127.0.0.1:4179']]) {
    await assert.rejects(nearby(args, async () => { requests++; return Response.json({}); }), /Usage/);
  }
  assert.equal(requests, 0);
});

test('rejects incompatible, private or malformed responses and never relays the contents', async () => {
  for (const response of [
    Response.redirect('https://example.invalid'), new Response('private', { status: 500 }),
    new Response('{"result":"found"}'), new Response('private', { headers: { 'Content-Type': 'application/json' } }),
    ...[null, [], {}, 'found', { result: 1 }, { result: 'pending' }, { result: 'private' },
      { result: 'found', owner: 'private' }].map(body => Response.json(body)),
  ]) {
    await assert.rejects(nearby(['1', 'scan'], async () => response), (error: Error) => {
      assert.match(error.message, /No valid reply|Unexpected nearby result/);
      assert.doesNotMatch(error.message, /private|example\.invalid/);
      return true;
    });
  }
});

test('a timed-out action is never retried', async () => {
  let requests = 0;
  await assert.rejects(nearby(['2', 'ring'], async () => {
    requests++;
    throw new DOMException('private', 'TimeoutError');
  }), /^Error: No valid reply from the local QEMU monitor\. Check port 4178 and the device state\.$/);
  assert.equal(requests, 1);
});

test('the CLI refuses proxy-enabled Node before connecting', () => {
  const result = spawnSync(process.execPath, ['src/link.mjs', 'nearby', '1', 'scan'], {
    cwd: new URL('../', import.meta.url), encoding: 'utf8', env: { ...process.env, NODE_USE_ENV_PROXY: '1' },
  });
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /Disable Node environment proxying/);
});
