# @sun-protocol/wallet-cli-sunswap-plugin

The `sunswap` command group for [wallet-cli](https://github.com/tronprotocol/wallet-cli), the agent-first command-line wallet for TRON and EVM chains.
Swaps through SunSwap V2, V3 and V4 and the SunPump bonding curve, SunSwap liquidity, and pool, position, token and price lookups on TRON.

## Requirements

- wallet-cli with plugin support and a plugin SDK of version 1.1 or a later 1.x (this package declares
  `sdkVersion` `^1.1.0`). Plugin support is on wallet-cli's `feat/plugin-architecture` branch and not
  yet in a release.
- Node.js 22.23.4+, 24.22.1+ or 26.12.1+.

## Install

From a checkout of [this repository](https://github.com/sun-protocol/wallet-cli-plugins), which builds against a wallet-cli
checkout as its [README](https://github.com/sun-protocol/wallet-cli-plugins#requirements) describes:

```bash
npm ci
npm run build
wallet-cli plugin install ./packages/sunswap
wallet-cli plugin list
```

This package is not on npm yet. Once it is published, it installs by name:

```bash
wallet-cli plugin install @sun-protocol/wallet-cli-sunswap-plugin
```

## Commands

| Command | What it does |
|---|---|
| [`sunswap add-liquidity`](https://github.com/sun-protocol/wallet-cli-plugins/blob/main/packages/sunswap/docs/commands/add-liquidity.md) | Add liquidity to a pool |
| [`sunswap remove-liquidity`](https://github.com/sun-protocol/wallet-cli-plugins/blob/main/packages/sunswap/docs/commands/remove-liquidity.md) | Withdraw liquidity from a pool |
| [`sunswap collect-fees`](https://github.com/sun-protocol/wallet-cli-plugins/blob/main/packages/sunswap/docs/commands/collect-fees.md) | Collect a position's earned fees |
| [`sunswap swap`](https://github.com/sun-protocol/wallet-cli-plugins/blob/main/packages/sunswap/docs/commands/swap.md) | Swap tokens through SunSwap or a SunPump curve |
| [`sunswap position-list`](https://github.com/sun-protocol/wallet-cli-plugins/blob/main/packages/sunswap/docs/commands/position-list.md) | List the liquidity positions held by an address |
| [`sunswap position-info`](https://github.com/sun-protocol/wallet-cli-plugins/blob/main/packages/sunswap/docs/commands/position-info.md) | Show one SunSwap V3 or V4 position |
| [`sunswap pool-list`](https://github.com/sun-protocol/wallet-cli-plugins/blob/main/packages/sunswap/docs/commands/pool-list.md) | List pools, ranked by TVL, volume, fees or APR |
| [`sunswap pool-search`](https://github.com/sun-protocol/wallet-cli-plugins/blob/main/packages/sunswap/docs/commands/pool-search.md) | Search pools by token symbol or pool address |
| [`sunswap token-list`](https://github.com/sun-protocol/wallet-cli-plugins/blob/main/packages/sunswap/docs/commands/token-list.md) | List the tokens traded on SunSwap |
| [`sunswap token-search`](https://github.com/sun-protocol/wallet-cli-plugins/blob/main/packages/sunswap/docs/commands/token-search.md) | Search the tokens traded on SunSwap by symbol |
| [`sunswap price`](https://github.com/sun-protocol/wallet-cli-plugins/blob/main/packages/sunswap/docs/commands/price.md) | Show the USD price of one or more tokens |

`wallet-cli sunswap <command> --help` shows the options of each command. What the plugin adds to wallet-cli's
JSON output and error codes is in [machine-interface.md](https://github.com/sun-protocol/wallet-cli-plugins/blob/main/packages/sunswap/docs/machine-interface.md).

## Credentials and settings

No credentials. The plugin reads the `sunswap` block of a network in wallet-cli's `config.yaml` (market and
router API URLs, `liquidity`), merged over the builtin defaults field by field; `swap` also reads the
`sunpump` block for the curve. Mainnet has every service by default; Nile has liquidity only. See
[Network settings](https://github.com/sun-protocol/wallet-cli-plugins#network-settings).

## License

[MIT](https://github.com/sun-protocol/wallet-cli-plugins/blob/main/LICENSE). The licences of the third-party packages bundled into `dist/index.mjs` are in
`dist/THIRD_PARTY_LICENSES.txt`.
