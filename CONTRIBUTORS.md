# Link contributors

Link prepares sync requests and handles companion-side device recovery, while [Gateway](https://github.com/tasc-run/gateway) compares revisions and holds pending reports.

<!-- tasc:credits -->

## Commit contributors

[@frnwtr](https://github.com/frnwtr)

[GitHub contributors](https://github.com/tasc-run/link/graphs/contributors) · [Request credit for testing, design or review](https://github.com/tasc-run/.github/blob/main/CONTRIBUTING.md#recognition)

<!-- /tasc:credits -->

## First contribution

Check what leaves a companion device. With Node.js 22.23.4 or later, run these commands from the repository root.

```sh
node src/link.mjs request examples/inventory.json
node --test test/preview.test.ts
```

Each item should contain only `id`, `base` and `revision`, in [inventory](examples/inventory.json) order. Try extending the [request test](test/preview.test.ts) with a fictional local file path and a display name. Assert that the output still matches the [sample request](examples/request.json) exactly. No phone, account or running Gateway is needed.

## Share your work

[Link #1](https://github.com/tasc-run/link/issues/1) has a second exercise. Keep the original reply and change the revision of Notes in a copy of the inventory. Share a small test showing how the preview handles the old reply.

[Search Link issues](https://github.com/tasc-run/link/issues) before opening one. Describe your proposed change or share a reproduction. Fork the repository, work on a branch and open a pull request linking the issue. Include the commands you ran and what you observed.

[Contribution guide](https://github.com/tasc-run/.github/blob/main/CONTRIBUTING.md) · [Report a vulnerability privately](https://github.com/tasc-run/.github/blob/main/SECURITY.md) · [All Tasc contributors](https://tasc.run/contributors/)
