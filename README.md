# wallet-cli SunSwap and SunPump plugins

Two [wallet-cli](../wallet-cli) plugins:

| Package                                               | Plugin    | Commands                                                                |
| ----------------------------------------------------- | --------- | ----------------------------------------------------------------------- |
| `packages/sunswap` (`@tron-walletcli/plugin-sunswap`) | `sunswap` | `wallet-cli sunswap ...`: swaps, liquidity, pools, positions, prices    |
| `packages/sunpump` (`@tron-walletcli/plugin-sunpump`) | `sunpump` | `wallet-cli sunpump ...`: bonding-curve trades, token lookups, launches |

Each package bundles to one `dist/index.mjs` that inlines its dependencies (sun-sdk, tronweb, lossless-json,
noble). `shared/` holds the source both packages use: the SunPump launchpad port and adapter, the curve
maths, the approval sequence, the slippage check, the token constants and the `sunswap`/`sunpump` network
settings. It is bundled into each package, so the plugins do not depend on each other at run time:
`sunswap swap` trades a token that is still on the SunPump curve with only the sunswap plugin installed.

Contract addresses and SDK defaults come from sun-sdk only.

## Layout

```
packages/<name>/
  index.ts              plugin definition: builds the services and registers commands, codes,
                        capabilities and follow-ups
  domain/               values and rules, including the plugin's error codes
  application/          use cases, ports and capability predicates
  adapters/inbound/     commands (one Zod schema each) and text formatters
  adapters/outbound/    SunSwap / SunPump APIs and contracts
shared/                 source bundled into both packages
docs/commands/          command reference
docs/machine-interface.md  what the plugins add to the wallet-cli machine contract
test/e2e/               end-to-end suite against a wallet-cli build
```

## Requirements

- Node.js 22.23.4+, 24.22.1+ or 26.12.1+.
- A wallet-cli checkout next to this one (`../wallet-cli`) with the plugin SDK built. The SDK is a
  `file:` dependency on `../wallet-cli/ts/plugin-sdk`:

  ```bash
  cd ../wallet-cli/ts && npm ci && npm run build:plugin-sdk
  ```

## Build and test

```bash
npm ci
npm run build        # packages/<name>/dist/index.mjs, and stamps the plugin API numbers into package.json
npm run typecheck
npm test             # unit tests, run against the real plugin API from the SDK's testing entry
npm run test:e2e     # builds, installs both plugins into a temporary home and runs the CLI
```

`npm run test:e2e` runs the wallet-cli build named by `WALLET_CLI` (default
`../wallet-cli/ts/dist/index.js`; build it with `npm run build` in `../wallet-cli/ts`).

## Install into wallet-cli

```bash
npm run build
wallet-cli plugin install ./packages/sunswap
wallet-cli plugin install ./packages/sunpump
wallet-cli plugin list
```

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

LGPL-3.0-or-later, as wallet-cli. See [LICENSE](LICENSE).
