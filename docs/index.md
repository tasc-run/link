# Link · Offline sync preview

**Experimental.** This command-line prototype builds a request for the
[personal gateway](https://github.com/tasc-run/gateway) and checks the shape,
order and actions of its response. It never applies a change. Native companion
apps, pairing and network transport are planned. No hardware is required or tested.

To move a note or an agenda between simulated devices, try the
[virtual cartridge lab](https://sim.tasc.run/core/#cartridge-lab).
That experiment uses a shared cartridge image and runs independently of Link.

## Run locally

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

## Read the result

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
