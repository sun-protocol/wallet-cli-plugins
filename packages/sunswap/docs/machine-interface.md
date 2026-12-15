# Machine interface: SunSwap

The envelope, exit codes, global options, time limit, `--wait` / `--no-wait`, dry run and unknown-outcome rules are those of [wallet-cli's machine interface](https://github.com/tronprotocol/wallet-cli/blob/develop/ts/docs/machine-interface.md); this page covers only what is specific to this plugin. Each command's fields are on its [reference page](commands/index.md).

For discovery and `meta.plugin` attribution, including plugins that cannot load and failures before command resolution, see [wallet-cli's plugin contract](https://github.com/tronprotocol/wallet-cli/blob/develop/ts/docs/machine-interface.md#plugins).

## Amounts

**Token amounts carry their scale.** In the `sunswap` payloads, every token amount is base units as a decimal string, and the object that carries it also carries the `decimals` needed to read it — `{address, symbol, decimals, amount}`. Where an amount sits at the top of a payload rather than inside a side, its scale is beside it under a matching name (`lpAmount` / `lpDecimals`). The exception is a SunSwap V3 / V4 position's `liquidity`, `liquidityAfter` and `liquidityExpected`: numbers the contract keeps, denominated in neither token, with no decimals. Token `decimals` from 0 to 77 are supported; SunSwap / SunPump contract or market metadata outside that range — or a market figure in scientific notation with an exponent beyond ±1000 — fails with `invalid_node_response` rather than being scaled.

## Text can show what JSON does not

A few text tables show a value the JSON deliberately leaves out. Both cases today are token **symbols** in `sunswap`: `sunswap price` fills its text `Symbol` column from the SunSwap catalogue, and `sunswap pool-list --token` names the quote token in its price column heading. A symbol is self-reported by the token contract and proves nothing — impersonations share real symbols — so the JSON stays address-keyed (`prices[].address`, `pairPrices[].quote`) and a caller identifies a token by its address.

## `meta.query`

Ordered listings echo their ordering as `{orderBy, sort}` in `meta.query`; `orderBy` is the CLI's own name for the field (`tvl`, …). Where the service sorts in one direction only, the command has no `--sort` flag and `sort` reports the constant `"desc"` — `sunswap token-list` is that case. A listing with no ordering flag at all (`sunswap token-search`, `sunswap pool-search`, `sunswap position-list`) omits `meta.query`.

## Warnings

The SunSwap commands report conditions worth branching on as `{code, message}` entries in `meta.warnings`, with codes that start with `sunswap_` (such as `sunswap_scan_truncated`).

## Pagination

`sunswap pool-list` / `pool-search` / `position-list` / `token-list` / `token-search` report their window in `meta.pagination`.

The SunSwap market listings may add `hasMore` to `meta.pagination` when the service supplies it — whether rows exist past this window — and can reach only the **first 1000 rows** of any ordering, because the data service serves no page past them: a window whose `--offset` + `--limit` goes beyond 1000 is refused locally as `invalid_value` (exit 2) before any request. Their `--offset` must also be a multiple of `--limit`. `sunswap pool-list --min-tvl` filters before it pages; if more than 1000 pools qualify, a non-TVL ordering can come back short, with `hasMore: true` and a `sunswap_scan_truncated` warning.

## Error codes

The plugin adds these codes to `errorCodes` in `wallet-cli --json-schema` when it loads successfully. All are exit `1`.

| Code | Meaning |
|---|---|
| `pool_not_found` | No SunSwap pool exists for that pair, so there is no ratio to size a one-sided deposit against. Name both amounts, or create the pool first |
| `pool_already_exists` | `sunswap add-liquidity --create-pool`: a V4 pool with that key (pair, fee, tick spacing, hooks) is already live. Deposit into it without `--create-pool` |
| `position_not_found` | No SunSwap position with that id under that protocol on this network |
| `no_matching_route` | The SunSwap route service found no path for that pair (`sunswap swap`). Retryable with the same input: routes appear and disappear with liquidity |
| `permit_mismatch` / `router_call_mismatch` | `sunswap swap`: the Permit2 grant did not match the planned swap, so it was not signed; or the encoded router call did not match the quoted swap, so it was not sent |

Codes of wallet-cli that the `sunswap` commands also use:

- `slippage_exceeded`: the node rejected a return below the floor. `sunswap swap` also refuses a `--min-out` above the quote with it, before signing, and `sunswap add-liquidity` (V3) and `remove-liquidity` (V3, V4) refuse a `--min0` / `--min1` above the estimate with it, before any approval or signature.
- `provider_rate_limited`: the SunSwap market and route services returned HTTP 429.
- `invalid_value` (exit `2`): a `sunswap` or `sunpump` network block in `config.yaml` is invalid. Only the commands of the `sunswap` and `sunpump` plugins fail; the message names the key.

## Transactions

**A command may send several transactions.** The `sunswap` liquidity commands and a router `sunswap swap` that spends a token approve before they act, and the approval must be on chain before the call that spends it. Each approval's txid is in `data.approvalTxIds`, in the order sent, beside the main `txId`.

- **Waiting.** Approvals always wait for confirmation, also with `--no-wait` (which applies only to the main transaction). The approvals and the main transaction share the command's [time limit](https://github.com/tronprotocol/wallet-cli/blob/develop/ts/docs/machine-interface.md#time-limit---timeout); an approval that does not confirm in time stops the command with `timeout` (exit 1) before the next step.
- **An approval's wait stops on an error.** When the error cannot be retried unchanged, the command stops with that error's code, the approval's id in `error.details.txId` and in `error.details.approvalTxIds`, and `outcome: "unknown"`.
- **A later step fails** — a confirmation timeout, another approval, the Permit2 signature, or the main call. The original error code is kept and `error.details.approvalTxIds` lists the approvals already submitted (text errors list them too). They are separate transactions and are not rolled back; a listed id records submission, not success, so check its receipt before retrying.
- **Re-running is safe:** an allowance that already suffices is not approved again.

**Trade receipts separate measured from quoted.** A confirmed `sunswap swap` reports `amountOut`, and the liquidity commands their token amounts — read from the transaction's own transfers and events, excluding network fees, with `amountsEstimated: false`. If the receipt cannot be read, the pre-trade estimate stays, `amountsEstimated` is `true` and a warning says why; a failed receipt read never turns a confirmed trade into a failure. A router swap's `priceImpactPercent` and trading fee remain quoted figures (`priceImpactEstimated: true`).

## `fee` and `feeCovers`

A dry run's `fee` is a lower bound, as for every wallet-cli command. The `--fee-limit` of the `sunswap` commands defaults to a constant and is never derived from an estimate.

**It may cover only part of the operation.** A call whose allowance is not yet on chain, or that embeds a Permit2 signature not yet made, cannot be simulated. Rather than fail, the commands that approve first report what they can and say so in `feeCovers`:

| `feeCovers` | `fee` is | When |
|---|---|---|
| `"all"` | the whole operation | the allowances already suffice, or the command needs none |
| `"approvals"` | the approval transactions only | an approval is still pending, so the main call is not estimable yet |
| `"none"` | a `{feeModel, note}` object, no figure | only an unsigned Permit2 grant stands in the way; there is no approval to price |

When an unsigned Permit2 grant prevents estimation, `feeUnavailableReason` explains the dependency. `fee` is **never omitted** — a missing key would read as "free". Because SunSwap V2 / V3 approvals are exact and consumed, a repeat of the same operation usually needs a fresh approval and reports `"approvals"` again.
