# @sun-protocol/wallet-cli-sunpump-plugin

`sunpump` is a plugin for [wallet-cli](https://github.com/tronprotocol/wallet-cli). SunPump is a token launchpad on TRON: a new
token trades against a bonding curve contract until it launches to SunSwap, a decentralized exchange. The
plugin buys and sells tokens on the curve, launches new tokens, and looks tokens up.

It needs wallet-cli with plugin support ([Requirements](#requirements)) and a TRON network: TRON mainnet
with the built-in configuration, which a network's settings change. No credentials; the settings are in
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
wallet-cli plugin install ./packages/sunpump
wallet-cli plugin list
```

This package is not on npm yet. Once it is published, it installs by name:

```bash
wallet-cli plugin install @sun-protocol/wallet-cli-sunpump-plugin
```

## Commands

| Command | What it does |
|---|---|
| [`sunpump buy`](https://github.com/sun-protocol/wallet-cli-plugins/blob/main/packages/sunpump/docs/commands/buy.md) | Buy a token on the SunPump bonding curve |
| [`sunpump token-list`](https://github.com/sun-protocol/wallet-cli-plugins/blob/main/packages/sunpump/docs/commands/token-list.md) | List tokens on the SunPump launchpad |
| [`sunpump token-info`](https://github.com/sun-protocol/wallet-cli-plugins/blob/main/packages/sunpump/docs/commands/token-info.md) | Show full details of one SunPump token |
| [`sunpump token-search`](https://github.com/sun-protocol/wallet-cli-plugins/blob/main/packages/sunpump/docs/commands/token-search.md) | Search SunPump tokens by symbol or name |
| [`sunpump sell`](https://github.com/sun-protocol/wallet-cli-plugins/blob/main/packages/sunpump/docs/commands/sell.md) | Sell a token on the SunPump bonding curve |
| [`sunpump launch`](https://github.com/sun-protocol/wallet-cli-plugins/blob/main/packages/sunpump/docs/commands/launch.md) | Create a new token on the bonding curve |

`wallet-cli sunpump <command> --help` shows the options of each command. What the plugin adds to wallet-cli's
JSON output and error codes is in [machine-interface.md](https://github.com/sun-protocol/wallet-cli-plugins/blob/main/packages/sunpump/docs/machine-interface.md).

## Credentials and settings

No credentials. The plugin reads the `sunpump` block of a network in wallet-cli's `config.yaml`, merged
over the builtin defaults field by field, so an explicit `false` turns a default off:

```yaml
networks:
  tron:
    sunpump:
      apiBaseUrl: https://example.test # http(s) URL; the SunPump API
      curve: true # bonding-curve trades
```

Mainnet has every service by default. An invalid `sunpump` block, or an invalid `sunswap` block (the
settings of the separate `sunswap` plugin), fails the commands with `invalid_value`.

## License

[MIT](https://github.com/sun-protocol/wallet-cli-plugins/blob/main/LICENSE). The licences of the third-party packages bundled into `dist/index.mjs` are in
`dist/THIRD_PARTY_LICENSES.txt`.
