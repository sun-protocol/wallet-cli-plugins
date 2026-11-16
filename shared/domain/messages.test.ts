import { describe, expect, it } from "vitest";
import { errorEnvelope } from "@tron-walletcli/plugin-sdk/testing";
import { selectFloor, slippageToBips } from "./curve.js";
import { offsetWindowToPage, refuseBeyondMarketWindow } from "./pagination.js";
import { sunpumpSortParam } from "../../packages/sunpump/domain/market.js";
import { parseMinTvl } from "../../packages/sunswap/domain/min-tvl.js";
import { normaliseProtocol } from "../../packages/sunswap/domain/protocol.js";
import { poolSortField } from "../../packages/sunswap/domain/sort.js";

// The core spells the input references of these messages as flags.
describe("CLI wording of the plugins' inner-layer messages", () => {
  function cliText(action: () => unknown): string {
    try {
      action();
    } catch (error) {
      return errorEnvelope(error as never).message;
    }
    throw new Error("expected a CLI error");
  }

  it.each<[string, () => unknown, string]>([
    [
      "page alignment",
      () => offsetWindowToPage({ offset: 5, limit: 4 }),
      "--offset must be a multiple of --limit (4); this service pages by whole pages",
    ],
    [
      "market window",
      () => refuseBeyondMarketWindow({ offset: 1000, limit: 20 }),
      "--offset + --limit may not exceed 1000; the data service exposes only the first 1000 rows of each ordering",
    ],
    ["protocol", () => normaliseProtocol("v9", ["V3", "V4"]), "--protocol must be one of V3, V4"],
    [
      "min TVL",
      () => parseMinTvl("abc"),
      '--min-tvl must be a non-negative decimal amount in USD, such as 100000 (got: "abc")',
    ],
    [
      "pool order",
      () => poolSortField("nope"),
      "--order-by must be one of tvl, volume-24h, fees-24h, apr",
    ],
    ["sort", () => sunpumpSortParam("created", "up"), "--sort must be one of asc, desc"],
    [
      "competing floors",
      () => selectFloor("0.05", "1"),
      "choose at most one of --slippage and --min-out",
    ],
    ["slippage range", () => slippageToBips("0.9"), "--slippage must be between 0.0001 and 0.5"],
  ])("renders the %s message as before", (_name, action, text) => {
    expect(cliText(action)).toBe(text);
  });
});
