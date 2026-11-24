# @sun-protocol/wallet-cli-sunpump-plugin

The `sunpump` command group for [wallet-cli](https://github.com/tronprotocol/wallet-cli), the agent-first command-line wallet for TRON and EVM chains.
Trades on the SunPump bonding curve, token lookups and token launches on TRON.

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

No credentials. The plugin reads the `sunpump` block of a network in wallet-cli's `config.yaml` (API URL,
`curve`), merged over the builtin defaults field by field. Mainnet has every service by default. See
[Network settings](https://github.com/sun-protocol/wallet-cli-plugins#network-settings).

## License

[MIT](https://github.com/sun-protocol/wallet-cli-plugins/blob/main/LICENSE). The licences of the third-party packages bundled into `dist/index.mjs` are in
`dist/THIRD_PARTY_LICENSES.txt`.
