# SunSwap and SunPump commands

Installed with the `sunswap` and `sunpump` plugins. Global options and the machine interface are described in
the wallet-cli documentation: [command index](https://github.com/tronprotocol/wallet-cli/blob/develop/ts/docs/commands/index.md) and
[machine interface](https://github.com/tronprotocol/wallet-cli/blob/develop/ts/docs/machine-interface.md). What these two plugins add to that
contract (their error codes, pagination, multi-transaction commands and `feeCovers`) is in
[machine-interface.md](../machine-interface.md).

## Availability

Every command is TRON only; against an EVM network it fails with **`family_mismatch`** before any node call.
`sunswap` and `sunpump` narrow further: `sunpump`, `sunswap swap` and the six `sunswap` market queries run on mainnet only, while `sunswap position-info` and the three liquidity commands run on `tron` and `nile`. Elsewhere they fail with **`unsupported_network_capability`**, and the message names the network that works. Availability is per network config, not per build: the market queries need `sunswap.marketApiBaseUrl`, `swap` needs `sunswap.routerApiBaseUrl` or `sunpump.curve: true`, `sunpump buy` / `sell` need `sunpump.curve: true`, the other `sunpump` commands need `sunpump.apiBaseUrl`, and the liquidity commands and `position-info` need `sunswap.liquidity: true`. Contract addresses come from the SunSwap / SunPump SDK, not from config.

## Commands

| Command | Page |
|---|---|
| `sunswap` (group) | [sunswap/index.md](sunswap/index.md) |
| `sunswap swap` | [sunswap/swap.md](sunswap/swap.md) |
| `sunswap add-liquidity` | [sunswap/add-liquidity.md](sunswap/add-liquidity.md) |
| `sunswap remove-liquidity` | [sunswap/remove-liquidity.md](sunswap/remove-liquidity.md) |
| `sunswap collect-fees` | [sunswap/collect-fees.md](sunswap/collect-fees.md) |
| `sunswap position-list` | [sunswap/position-list.md](sunswap/position-list.md) |
| `sunswap position-info` | [sunswap/position-info.md](sunswap/position-info.md) |
| `sunswap pool-list` | [sunswap/pool-list.md](sunswap/pool-list.md) |
| `sunswap pool-search` | [sunswap/pool-search.md](sunswap/pool-search.md) |
| `sunswap token-list` | [sunswap/token-list.md](sunswap/token-list.md) |
| `sunswap token-search` | [sunswap/token-search.md](sunswap/token-search.md) |
| `sunswap price` | [sunswap/price.md](sunswap/price.md) |
| `sunpump` (group) | [sunpump/index.md](sunpump/index.md) |
| `sunpump buy` | [sunpump/buy.md](sunpump/buy.md) |
| `sunpump sell` | [sunpump/sell.md](sunpump/sell.md) |
| `sunpump launch` | [sunpump/launch.md](sunpump/launch.md) |
| `sunpump token-list` | [sunpump/token-list.md](sunpump/token-list.md) |
| `sunpump token-info` | [sunpump/token-info.md](sunpump/token-info.md) |
| `sunpump token-search` | [sunpump/token-search.md](sunpump/token-search.md) |
