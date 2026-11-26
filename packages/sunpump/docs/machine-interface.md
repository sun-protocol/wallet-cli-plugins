# Machine interface: SunPump

The envelope, exit codes, global options, time limit, `--wait` / `--no-wait`, dry run and unknown-outcome rules are those of [wallet-cli's machine interface](https://github.com/tronprotocol/wallet-cli/blob/develop/ts/docs/machine-interface.md); this page covers only what is specific to this plugin. Each command's fields are on its [reference page](commands/index.md).

For discovery and `meta.plugin` attribution, including plugins that cannot load and failures before command resolution, see [wallet-cli's plugin contract](https://github.com/tronprotocol/wallet-cli/blob/develop/ts/docs/machine-interface.md#plugins).

## Amounts

**Token amounts carry their scale.** In the `sunpump` payloads, every token amount is base units as a decimal string, and the object that carries it also carries the `decimals` needed to read it — `{address, symbol, decimals, amount}`. Where an amount sits at the top of a payload, its scale is beside it under a matching name (`tokensIn` / `tokenDecimals`). Token `decimals` from 0 to 77 are supported; SunPump contract or market metadata outside that range — or a market figure in scientific notation with an exponent beyond ±1000 — fails with `invalid_node_response` rather than being scaled.

## `meta.query`

Ordered listings echo their ordering as `{orderBy, sort}` in `meta.query`; `orderBy` is the CLI's own name for the field (`market-cap`, …).

## Pagination

`sunpump token-list` / `token-search` report their window in `meta.pagination`.

`sunpump` listings report `total: null` (the service reports no usable count); a page shorter than `--limit` is the end.

## Error codes

The plugin adds these codes to `errorCodes` in `wallet-cli --json-schema` when it loads successfully. All are exit `1`.

| Code | Meaning |
|---|---|
| `launchpad_token_not_found` | That address is not a SunPump token on this network (`sunpump buy` / `sell` / `token-info`) |
| `launchpad_trading_closed` | The token's bonding curve is closed — it is awaiting launch, or it has launched and moved to SunSwap. The message distinguishes the two: one is a wait, the other a redirect to `sunswap swap` |
| `launch_outcome_unknown` | `sunpump launch`: the create call failed without the service refusing it — a timeout, a 5xx, a dropped connection, or a reply that does not parse or names no token. `error.details.outcome` is `"unknown"`. The token may exist — look it up with `sunpump token-search <symbol>` (`error.details.symbol`) before launching again. `error.details.failure` / `httpStatus` say what went wrong, where known |

Codes of wallet-cli that the `sunpump` commands also use:

- `slippage_exceeded`: the node rejected a return below the floor.
- `provider_rate_limited`: the SunPump API returned HTTP 429.
- `invalid_value` (exit `2`): a `sunswap` or `sunpump` network block in `config.yaml` is invalid. Only the commands of the `sunswap` and `sunpump` plugins fail; the message names the key.

### `launch_outcome_unknown`

`sunpump launch` is the one service-side write that does not leave this to the caller: a create call that fails in any way short of the service refusing it (a timeout, a 5xx, a dropped connection, a reply that does not parse or names no token) fails as `launch_outcome_unknown` (`retry: "never"`), because the service deploys the token before it replies.

The error carries `error.details.outcome: "unknown"`. Reconcile with `sunpump token-search` before launching again.

## Transactions

**A command may send several transactions.** A first `sunpump sell` approves before it acts, and the approval must be on chain before the call that spends it. Each approval's txid is in `data.approvalTxIds`, in the order sent, beside the main `txId`.

- **Waiting.** Approvals always wait for confirmation, also with `--no-wait` (which applies only to the main transaction). The approvals and the main transaction share the command's [time limit](https://github.com/tronprotocol/wallet-cli/blob/develop/ts/docs/machine-interface.md#time-limit---timeout); an approval that does not confirm in time stops the command with `timeout` (exit 1) before the next step.
- **An approval's wait stops on an error.** When the error cannot be retried unchanged, the command stops with that error's code, the approval's id in `error.details.txId` and in `error.details.approvalTxIds`, and `outcome: "unknown"`.
- **A later step fails** — a confirmation timeout or the main call. The original error code is kept and `error.details.approvalTxIds` lists the approvals already submitted (text errors list them too). They are separate transactions and are not rolled back; a listed id records submission, not success, so check its receipt before retrying.
- **Re-running is safe:** an allowance that already suffices is not approved again.

**One command writes without a transaction of ours.** `sunpump launch` asks SunPump to create a token; the service signs it, pays for it and chooses its owner. So there is no `stage`, no `confirmed`, no fee, and no `--wait` or `--no-wait` — and `data.token.owner` is the creator the service picked, **not** the local account. Its `createTxHash` is the service's own: use `tx info` to find out whether it is on chain yet. A refusal from that service is `provider_error` (exit `1`), including a name or symbol it will not accept.

**Trade receipts separate measured from quoted.** A confirmed `sunpump buy` reports `tokensOut`, and `sunpump sell` `trxOut` — read from the transaction's own transfers and events, excluding network fees, with `amountsEstimated: false`. If the receipt cannot be read, the pre-trade estimate stays, `amountsEstimated` is `true` and a warning says why; a failed receipt read never turns a confirmed trade into a failure.

## `fee` and `feeCovers`

A dry run's `fee` is a lower bound, as for every wallet-cli command. The `--fee-limit` of `sunpump buy` and `sell` defaults to a constant and is never derived from an estimate.

**It may cover only part of the operation.** A call whose allowance is not yet on chain cannot be simulated. Rather than fail, `sunpump buy` and `sell` report what they can and say so in `feeCovers`:

| `feeCovers` | `fee` is | When |
|---|---|---|
| `"all"` | the whole operation | the allowances already suffice, or the command needs none |
| `"approvals"` | the approval transactions only | an approval is still pending, so the main call is not estimable yet |

`fee` is **never omitted** — a missing key would read as "free".
