import { describe, expect, it } from "vitest";
import { SunPumpTradeFormatters } from "./sunpump-trade.js";

const CTX = { net: { family: "tron", nativeSymbol: "TRX" } } as never;

const quote = (extra: Record<string, unknown>) =>
  SunPumpTradeFormatters.sunpumpTrade(
    {
      kind: "sunpump-sell",
      mode: "quote",
      tokenAddress: "token",
      tokenSymbol: "TKN",
      tokenDecimals: 6,
      tokensIn: "1000000",
      trxOutExpected: "22728",
      platformFee: "10000",
      platformFeePercent: "30.55",
      ...extra,
    },
    CTX,
  );

describe("the platform fee note", () => {
  it("states the minimum the result carries", () => {
    expect(quote({ platformFeeMinimum: "20000" })).toContain(
      "Platform fee is 30.55% of this sell (0.02 TRX minimum).",
    );
  });

  it("states no minimum the result does not carry", () => {
    const text = quote({});
    expect(text).toContain("Platform fee is 30.55% of this sell.");
    expect(text).not.toContain("minimum)");
  });
});

it.each(["sunpump-buy", "sunpump-sell"])(
  "labels %s output as quoted after confirmation",
  (kind) => {
    const text = SunPumpTradeFormatters.sunpumpTrade(
      {
        kind,
        stage: "confirmed",
        tokenAddress: "token",
        tokenSymbol: "TKN",
        tokenDecimals: 6,
        trxIn: "1000000",
        tokensIn: "1000000",
        tokensOutExpected: "2000000",
        trxOutExpected: "2000000",
        platformFee: "1000",
      },
      CTX,
    );
    expect(text).toContain("Received (est)");
    expect(text).not.toMatch(/(?:Bought|Sold) .* for /);
  },
);

it.each(["sunpump-buy", "sunpump-sell"])(
  "renders verified %s output instead of the quote",
  (kind) => {
    const text = SunPumpTradeFormatters.sunpumpTrade(
      {
        kind,
        stage: "confirmed",
        tokenAddress: "token",
        tokenSymbol: "TKN",
        tokenDecimals: 6,
        trxIn: "1000000",
        tokensIn: "1000000",
        tokensOutExpected: "999000000",
        trxOutExpected: "999000000",
        tokensOut: "1230000",
        trxOut: "1230000",
        platformFee: "10000",
      },
      CTX,
    );
    expect(text).toContain("Received");
    expect(text).not.toContain("Received (est)");
    expect(text).toContain("1.23");
    expect(text).not.toContain("999");
  },
);

it("shows the allowance a sale granted next to its approval tx", () => {
  const text = SunPumpTradeFormatters.sunpumpTrade(
    {
      kind: "sunpump-sell",
      stage: "confirmed",
      tokenAddress: "token",
      tokenSymbol: "TKN",
      tokenDecimals: 6,
      tokensIn: "1000000",
      trxOutExpected: "2000000",
      platformFee: "1000",
      approvals: [{ spender: "launchpad", amount: "unlimited" }],
      approvalTxIds: ["approval-tx"],
    },
    CTX,
  );
  expect(text).toContain("launchpad");
  expect(text).toContain("unlimited  (spender is an upgradeable proxy)");
  expect(text).not.toContain("will be sent first");
  expect(text).toContain("approval-tx");
});
