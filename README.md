<img align="right" width="76" height="76" alt="" src="https://raw.githubusercontent.com/tasc-run/workspace/main/design-system/identity/link.svg">

# Tasc / Link

Link helps a simulated owner find a Tasc device. It also previews synchronization between a local inventory and a sample [Gateway](https://gateway.tasc.run/) inventory.

[Project page](https://link.tasc.run/) · [Documentation](docs/index.md) · [Roadmap](https://github.com/orgs/tasc-run/projects/1) · [Discussions](https://github.com/tasc-run/.github/discussions) · [Contributors](CONTRIBUTORS.md) · [Contributing](https://github.com/tasc-run/.github/blob/main/CONTRIBUTING.md)

## Project status

**Early development — establishing the foundations.**

[Tasc Find](docs/index.md#tasc-find) opens encrypted reports from a virtual mesh. A device fix and a witness's approximate location have distinct labels. The [nearby experiment](docs/index.md#find-a-simulated-device) covers pairing, scanning, ringing and a separation alert with two virtual phones. The inventory preview lists proposed changes without copying records. Physical pairing, wireless transport and native companion apps are [planned](https://github.com/tasc-run/specs/blob/main/docs/roadmap.md#milestones).

## Development

Use Node.js 22.23.4 or later. No package installation is required.

```sh
node --test
node src/link.mjs request examples/inventory.json
```

To try Link with the ordinary local [QEMU monitor](http://127.0.0.1:4178/), choose **Settings → Find my device → Pair** on the simulated device. Run `node src/link.mjs nearby 1 request`, approve Phone 1 on the device and run `node src/link.mjs nearby 1 scan`. See the [development guide](docs/index.md) for the full sequence and limitations.

## Across Tasc

[Core](https://github.com/tasc-run/core) · [Specs](https://github.com/tasc-run/specs) · [Registry](https://github.com/tasc-run/registry) · [Gateway](https://github.com/tasc-run/gateway) · [Workspace](https://github.com/tasc-run/workspace) · [Web](https://github.com/tasc-run/web) · [Community](https://github.com/tasc-run/.github)

[Security reporting](https://github.com/tasc-run/.github/blob/main/SECURITY.md) · [Governance](https://github.com/tasc-run/.github/blob/main/GOVERNANCE.md) · [RFCs](https://github.com/tasc-run/specs/tree/main/rfcs)

## License

Original Link code, tests, example JSON fixtures and code snippets in
documentation are under [Apache 2.0](LICENSE).

Original documentation and specifications are under [CC BY 4.0](LICENSES/CC-BY-4.0.txt).

The Tasc name, logos, illustrations and other visual assets are reserved under
the [brand policy](https://github.com/tasc-run/.github/blob/main/BRAND.md).
Third-party material, including fonts and dependencies, retains its own terms.
