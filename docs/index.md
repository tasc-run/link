# Link · Nearby simulation and offline sync preview

**Experimental.** Use Link to test device recovery on a local QEMU instance
or compare two sample inventories. Both workflows run without a physical phone.
Real Bluetooth pairing and native companion apps remain planned.

[Try two virtual phones in the browser](https://sim.tasc.run/core/?app=finder) or follow the [device walkthrough](https://github.com/tasc-run/core/blob/main/docs/nearby.md).

To move a note or an agenda between simulated devices, try the
[virtual cartridge lab](https://sim.tasc.run/core/#cartridge-lab).
That experiment uses a shared cartridge image and runs independently of Link.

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
They provide no authentication. Link sends one command to the ordinary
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
