import { describe, expect, it } from "vitest";
import { TextFormatters } from "./index.js";

const USDT = "TXYZopYRdj2D9XRtbG411XZZ3kM5VkAeBf";
const WTRX = "TYsbWxNnyTgsZaTFaue9hqpxkU3Fkco94a";

describe("token-book notes", () => {
  it("is appended under a liquidity receipt", () => {
    const out = TextFormatters.sunswapRemoveLiquidity(
      {
        protocol: "V2",
        mode: "dry-run",
        token0: { address: USDT, symbol: "MYUSD", decimals: 6, amount: "1", amountMinimum: "1" },
        token1: { address: WTRX, symbol: "WTRX", decimals: 6, amount: "1", amountMinimum: "1" },
        recipient: USDT,
        deadline: 1790234906,
        fromTokenBook: [USDT],
      } as never,
      { net: { family: "tron", nativeSymbol: "TRX", id: "tron:3448148188" } } as never,
    );
    expect(out).toContain(`MYUSD is ${USDT} (from your token book).`);
  });
});
