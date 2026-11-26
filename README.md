# wallet-cli SunSwap and SunPump plugins

Plugins for [wallet-cli](https://github.com/tronprotocol/wallet-cli):

| Package                                                        | Plugin                                               | Commands                                                                |
| -------------------------------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------- |
| `packages/sunswap` (`@sun-protocol/wallet-cli-sunswap-plugin`) | [`sunswap`](packages/sunswap/docs/commands/index.md) | `wallet-cli sunswap ...`: swaps, liquidity, pools, positions, prices    |
| `packages/sunpump` (`@sun-protocol/wallet-cli-sunpump-plugin`) | [`sunpump`](packages/sunpump/docs/commands/index.md) | `wallet-cli sunpump ...`: bonding-curve trades, token lookups, launches |

Each package bundles to one `dist/index.mjs` that inlines its dependencies (sun-sdk, tronweb, lossless-json,
noble), and nothing from the SDK root, which holds types only. It imports the four SDK runtime entries
(`@tron-walletcli/plugin-sdk/domain`, `/application`, `/cli`, `/http`) by name, and wallet-cli answers those imports. `shared/` holds the source
both packages use: the SunPump launchpad port and adapter, the curve maths, the approval sequence, the
slippage check, the token constants and the `sunswap`/`sunpump` network settings. It is bundled into each
package, so the plugins do not depend on each other at run time:
`sunswap swap` trades a token that is still on the SunPump curve with only the sunswap plugin installed.

Contract addresses and SDK defaults come from sun-sdk only.

## Layout

```
packages/<name>/
  index.ts              exports register(host): builds the services and registers commands, codes
                        and capabilities
  domain/               values and rules, including the plugin's error codes
  application/          use cases, ports and capability predicates
  adapters/inbound/     commands (one Zod schema each) and text formatters
  adapters/outbound/    SunSwap / SunPump APIs and contracts
  docs/commands/        command reference
  docs/machine-interface.md  what the plugin adds to the wallet-cli machine contract
shared/                 source bundled into both packages
test/e2e/               end-to-end suite against a wallet-cli build
```

## Requirements

- Node.js 22.23.4+, 24.22.1+ or 26.12.1+.
- A wallet-cli checkout two directories up (`../../wallet-cli`, beside the directory that holds this
  repository) with the plugin SDK built. The plugin SDK is not on npm: this repository
  depends on it as `file:../../wallet-cli/ts/plugin-sdk`, so a build needs that checkout:

  ```bash
  (cd ../../wallet-cli/ts && npm ci && npm run build:plugin-sdk)
  ```

## Build and test

```bash
npm ci
npm run build        # packages/<name>/dist/index.mjs, then stamps the SDK version into package.json
npm run typecheck
npm test             # unit tests, run against the real plugin SDK from its testing entry
npm run depcruise    # import rules (below)
npm run test:e2e     # builds, installs both plugins from a local registry into a temporary home, runs the CLI
```

`@tron-walletcli/plugin-sdk/testing` inlines a second copy of the wallet-cli core, so only tests may use it:

- the unit project in `vitest.config.ts` resolves it under the `wallet-cli-testing` export condition;
- `npm run build` fails when a module of a plugin's import graph imports it
  (`scripts/no-testing-entry.mjs`);
- inside wallet-cli it throws when it is loaded.

`npm run depcruise` checks the imports of `packages/` and `shared/` with `.dependency-cruiser.cjs`. It has
no baseline: any violation fails.

| Rule | What it refuses |
|---|---|
| `sdk-adapters-only` | a `@sun-protocol/sun-sdk-*` import outside `adapters/outbound/` |
| `no-runtime-import` | `@sun-protocol/sun-sdk-runtime`, except in the read-only runtime wrapper `packages/sunswap/adapters/outbound/sunswap/sdk-runtime.ts` |
| `domain-imports-nothing-outward` | `domain/` importing `application/`, `adapters/` or a package's `index.ts` |
| `application-imports-domain-only` | `application/` importing `adapters/` or a package's `index.ts` |
| `inbound-not-outbound`, `outbound-not-inbound` | inbound and outbound adapters importing each other |
| `no-cross-package` | one package importing the other; shared code lives in `shared/` |
| `no-circular` | circular imports |

The layer rules apply to each `packages/<name>/` and to `shared/`, and they skip test files. The SDK rules
apply to test files too.

The sun-sdk placement and runtime-wrapper rules are complete; the layer rules cover the main directions only.
The per-layer plugin SDK entries, outbound adapters importing `application/` beyond ports and contracts,
ports and contracts staying innermost, and imports from `shared/` into a package are checked in review.

`npm run test:e2e` runs the wallet-cli build named by `WALLET_CLI` (default
`../../wallet-cli/ts/dist/index.js`; build it with `npm run build` in `../../wallet-cli/ts`).

## Install into wallet-cli

wallet-cli installs a plugin only by its npm package name. The packages are not on npm yet; until they are,
publish them to a private or local npm registry and set `pluginRegistry` to it, as the
[wallet-cli plugins guide](https://github.com/tronprotocol/wallet-cli/blob/develop/ts/docs/guide/plugins.md) describes.

```bash
wallet-cli plugin install @sun-protocol/wallet-cli-sunswap-plugin
wallet-cli plugin install @sun-protocol/wallet-cli-sunpump-plugin
wallet-cli plugin list
```

Each package's own README (`packages/<name>/README.md`) lists its commands, credentials and settings.

## Network settings

Each plugin reads its block of a network in wallet-cli's `config.yaml`. A block is merged over the builtin
defaults field by field, so an explicit `false` turns a default off. An invalid block fails the plugin's
commands with `invalid_value`.

```yaml
networks:
  nile:
    sunswap:
      marketApiBaseUrl: https://example.test # http(s) URL; the market API and price source
      routerApiBaseUrl: https://example.test # http(s) URL; the swap route service
      liquidity: true # contract-backed liquidity
    sunpump:
      apiBaseUrl: https://example.test # http(s) URL; the SunPump API
      curve: true # bonding-curve trades
```

Builtin defaults: mainnet has every SunSwap and SunPump service; Nile has SunSwap liquidity only.

## License

MIT. See [LICENSE](LICENSE).
