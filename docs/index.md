# Link · Tasc Find, nearby simulation and offline sync preview

**Experimental.** Try device recovery with fictional positions, control two
virtual phones in local QEMU or compare two sample inventories. Real Bluetooth
pairing, LoRa delivery and native companion apps remain planned.

[Try two virtual phones in the browser](https://sim.tasc.run/core/?app=finder) or follow the [device walkthrough](https://github.com/tasc-run/core/blob/main/docs/nearby.md).

To move a note or an agenda between simulated devices, try the
[virtual cartridge lab](https://sim.tasc.run/core/#cartridge-lab).
That experiment uses a shared cartridge image and runs independently of Link.

## Tasc Find

Open [Find my device](https://sim.tasc.run/core/?app=finder), choose **Pair**
and press **Request** under Tasc Link · Nearby. On the device, check the phone
number, choose **Allow** and press **Enable LoRa** to open the Tasc Find simulation.

The [owner module](../src/find.ts) runs in the browser and the local QEMU
test harness. Use only simulated positions. No keys or reports are written
to disk by this module. It needs a secure browser context or a local Node.js
runtime with Web Crypto. Run `node --test test/find.test.ts` from Link.

Each recovery attempt gets a random 16-byte identifier, a fresh device key
and a one-time public key for witnesses. Only the device role receives the
function that seals a device fix. A public beacon carries only the identifier
and public key. The owner accepts the first valid report for that identifier.

| Report | How to read it | Size before transport framing |
| --- | --- | --- |
| Device | The simulated device supplied its own fix. | 60 bytes |
| Witness | A direct receiver reported its **own** location. Its accuracy describes that receiver. The distance to the missing device is unknown. | 125 bytes |

Anyone with the public beacon can submit a witness report. The witness can
be mistaken or dishonest. A valid envelope cannot establish physical proximity.
Relays can see the rotating identifier, report type, length and transmission
timing. The simulated coordinates, accuracy and observation time are encrypted.

### Packet and session limits

The header contains the identifier, version 1, report type (1 for device or 2
for witness), a 12-byte nonce and, for witnesses, a 65-byte ephemeral public
key. AES-256-GCM authenticates the header and protects the 14-byte payload with
a 16-byte tag. The payload holds seconds, latitude and longitude in units of
0.00001 degrees and accuracy in metres. Integer fields are big-endian.
The witness path uses P-256 ECDH and HKDF-SHA-256 with the identifier as salt
and `tasc-find-witness-v1` as context. The simulation transfers lowercase hex.

An owner keeps up to 32 tickets in memory. Reports expire 900 seconds after
the ticket was issued, including time spent waiting for delivery. Future or
pre-issue observations, malformed packets, duplicates and reports for a
different owner are refused. Reset retires all pending tickets, including
deliveries in progress. This experiment models disposable credentials. Real
ownership, provisioning and independent security review are still required.

## Find a simulated device

Start the ordinary QEMU monitor from [Workspace](https://github.com/tasc-run/workspace)
with `pnpm firmware:screen` and open [the local monitor](http://127.0.0.1:4178/).
Use Node.js 22.23.4 or later from the Link checkout. No install or account is required.

1. On the awake device, choose **Settings → Find my device → Pair**.
2. Run `node src/link.mjs nearby 1 request`. Check that the device names Phone 1,
   then select **Allow** on the device. A pending request alone grants no access.
3. Run `node src/link.mjs nearby 1 scan` and then `node src/link.mjs nearby 1 ring`.
   Check the simulated ringing state on the device and choose **Stop**.
   The CLI itself plays no sound.
4. Run `node src/link.mjs nearby 2 scan`. Phone 2 should receive **Unavailable**.
   The second phone can check for a safety alert during a simulated separation.

### Try the separation alert

With Phone 1 still paired, run these commands individually.

```sh
node src/link.mjs nearby 1 away
# Wait 30 seconds for the simulated separation alert.
node src/link.mjs nearby 2 safety
node src/link.mjs nearby 2 ring
node src/link.mjs nearby 1 return
```

During the alert, the second phone can request a ring to help someone find the
device. It cannot become the owner or scan for the owner's device. After the
owner returns, repeat the safety check and expect **Unavailable**. Use **Pause**
on the device to suspend discovery, **Resume** to enable it again or **Forget**
to clear the pairing. Pairing is temporary and ends on reboot. Guests and
sleeping devices cannot enroll a phone.

Phone numbers 1 and 2 are test roles anyone running the CLI can select.
They provide no authentication. The Nearby CLI sends one command to the ordinary
loopback monitor on port 4178. It never opens the protected monitor, reads a
location, contacts a finding network or follows a redirect. An unavailable
action, invalid response or connection failure exits with status 1. After a
timeout check the device before retrying. No request is retried automatically.

This simulation has no Apple Find My or Google Find Hub integration. For
the distinction between finding a device, sharing a mesh position and
calling for help, read [Location and safety](https://github.com/tasc-run/specs/blob/main/docs/location.md).

## Run the offline sync preview

The inventory commands build a request for the [personal gateway](https://github.com/tasc-run/gateway)
and check the shape, order and actions of its response. They never apply a change.

Use Node.js 22.23.4 or later from the repository root. No installation is needed.

```sh
node --test
node src/link.mjs request examples/inventory.json
node src/link.mjs preview examples/inventory.json < examples/response.json
```

With Gateway checked out alongside Link, try the full round trip from Link.

```sh
node src/link.mjs request examples/inventory.json |
  node ../gateway/src/gateway.mjs ../gateway/examples/remote.json |
  node src/link.mjs preview examples/inventory.json
```

### Read the result

The local inventory uses an opaque ID, a shared baseline revision and a current
revision for each record. Only these fields leave the inventory. Use synthetic
data because even identifiers can reveal information. Tokens are case-sensitive
and use 1–64 ASCII letters, digits, periods, underscores or hyphens.

In the sample, calendar has a remote change (`pull`), notes has a local change
(`push`), reading needs review (`conflict`), tasks already matches (`unchanged`)
and weather has no known remote copy (`unknown`). Missing records never imply deletion.

**Next step.** Add a test and protocol proposal for detecting a stale response
when the inventory changes between request and preview. The current check only
matches IDs in order, not revisions. Never use the preview to authorize writes.
