const origin = 'http://127.0.0.1:4178';
const replies = {
  request: ['pending', 'Pairing requested. Choose Allow on the simulated device.'],
  scan: ['found', 'Simulated device found nearby.'],
  ring: ['ringing', 'Ring simulated on the device. The CLI plays no sound.'],
  away: ['away', 'Simulated owner is away.'],
  return: ['nearby', 'Simulated owner is nearby again.'],
  safety: ['alert', 'Separation alert detected. Use ring to locate the simulated device.'],
} as const;

export async function nearby(args: string[], send: typeof fetch = fetch) {
  const [phone, action] = args;
  if (args.length !== 2 || (phone !== '1' && phone !== '2') || !Object.hasOwn(replies, action)) {
    throw new Error('Usage: node src/link.mjs nearby <1|2> <request|scan|ring|away|return|safety>');
  }
  // Keep the command on loopback even when a host enables Node's proxy support.
  if (process.env.NODE_USE_ENV_PROXY === '1' || process.execArgv.includes('--use-env-proxy') ||
      process.env.NODE_OPTIONS?.includes('--use-env-proxy')) {
    throw new Error('Disable Node environment proxying for the local monitor.');
  }

  const [expected, message] = replies[action as keyof typeof replies];
  let body: unknown;
  try {
    const response = await send(origin + '/nearby', {
      method: 'POST', redirect: 'error', credentials: 'omit', signal: AbortSignal.timeout(5000),
      headers: { Origin: origin, 'X-Tasc-Console': '1', 'Content-Type': 'text/plain' },
      body: 'link-' + action + '-' + phone,
    });
    if (response.status !== 200 || response.redirected ||
        response.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      throw new Error();
    }
    body = await response.json();
  } catch {
    // A monitor response or transport exception may contain private data.
    throw new Error('No valid reply from the local QEMU monitor. Check port 4178 and the device state.');
  }
  if (!body || typeof body !== 'object' || Object.keys(body).length !== 1 || !('result' in body) ||
      (body.result !== expected && body.result !== 'unavailable')) {
    throw new Error('Unexpected nearby result from the local QEMU monitor.');
  }
  if (body.result === 'unavailable') throw new Error('Unavailable for this phone or device state.');
  return message;
}
