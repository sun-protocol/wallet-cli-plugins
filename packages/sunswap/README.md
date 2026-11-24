# @sun-protocol/wallet-cli-sunswap-plugin

`sunswap` is a plugin for [wallet-cli](https://github.com/tronprotocol/wallet-cli). SunSwap is a decentralized exchange (DEX) on
TRON. The plugin swaps tokens, adds and removes SunSwap liquidity and collects its fees, and looks up pools,
positions, tokens and prices.

It needs wallet-cli with plugin support ([Requirements](#requirements)) and a TRON network. With the
built-in configuration the market queries and `swap` run on mainnet, the liquidity commands and
`position-info` on mainnet and Nile; a network's settings change that. No credentials; the settings are in
[Credentials and settings](#credentials-and-settings).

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

No credentials. The plugin reads the `sunswap` block of a network in wallet-cli's `config.yaml`, merged
over the builtin defaults field by field, so an explicit `false` turns a default off:

```yaml
networks:
  nile:
    sunswap:
      marketApiBaseUrl: https://example.test # http(s) URL; the market API and price source
      routerApiBaseUrl: https://example.test # http(s) URL; the swap route service
      liquidity: true # contract-backed liquidity
    sunpump:
      curve: true # bonding-curve trades
```

`swap` also reads `curve` from the `sunpump` block, which turns on trades on the bonding curve of a
SunPump token; the separate `sunpump` plugin need not be installed. Mainnet has every service by default;
Nile has liquidity only. An invalid `sunswap` or `sunpump` block fails the commands with `invalid_value`.

## License

[MIT](https://github.com/sun-protocol/wallet-cli-plugins/blob/main/LICENSE). The licences of the third-party packages bundled into `dist/index.mjs` are in
`dist/THIRD_PARTY_LICENSES.txt`.
