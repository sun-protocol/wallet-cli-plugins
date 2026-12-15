import { describe, expect, it } from "vitest";
import type { ZodObject, ZodRawShape } from "zod";
import { CliError } from "@tron-walletcli/plugin-sdk/domain";
import { composeRefines, parseInputSchema } from "@tron-walletcli/plugin-sdk/testing";
import { sunswapAddLiquidityCommand as commandFor } from "./add-liquidity.js";

const sunswapAddLiquidityCommand = commandFor({} as never);
import { exitCodeOf } from "@tron-walletcli/plugin-sdk/cli";

const schema = composeRefines(
  sunswapAddLiquidityCommand.fields as ZodObject<ZodRawShape>,
  sunswapAddLiquidityCommand.refine,
);

const USDD = "TGjgvdTWWrybVLaVeFqSyVqJQWjxqRYbaK";
const USDT = "TXYZopYRdj2D9XRtbG411XZZ3kM5VkAeBf";

function refusal(argv: Record<string, unknown>): CliError {
  try {
    parseInputSchema(schema, argv);
  } catch (error) {
    if (error instanceof CliError) return error;
    throw error;
  }
  throw new Error("expected a refusal");
}

describe("sunswap add-liquidity — V4 pool refusals", () => {
  it("refuses --sqrt-price without --create-pool as invalid_option", () => {
    const error = refusal({
      protocol: "V4",
      token0: "TRX",
      token1: USDT,
      amount0: "10",
      sqrtPrice: "79228162514264337593543950336",
    });
    expect(error).toMatchObject({ code: "invalid_option" });
    expect(exitCodeOf(error)).toBe(2);
    expect(error.message).toMatch(/^invalid --sqrt-price: /);
  });

  it("still refuses --create-pool without --sqrt-price as missing_option", () => {
    const error = refusal({
      protocol: "V4",
      token0: "TRX",
      token1: USDT,
      amount0: "10",
      createPool: true,
      fee: 500,
      tickSpacing: 10,
    });
    expect(error).toMatchObject({ code: "missing_option" });
  });

  it("refuses a pool whose two currencies are the same token as same_token, exit 1", () => {
    const error = refusal({
      protocol: "V4",
      token0: USDD,
      token1: USDD,
      amount0: "10",
      fee: 500,
      tickSpacing: 10,
    });
    expect(error).toMatchObject({ code: "same_token" });
    expect(exitCodeOf(error)).toBe(1);
  });

  it("reports an earlier flag refusal before same_token", () => {
    const error = refusal({
      protocol: "V4",
      token0: USDD,
      token1: USDD,
      amount0: "10",
      min0: "1",
      fee: 500,
      tickSpacing: 10,
    });
    expect(error).toMatchObject({ code: "invalid_option" });
    expect(error.message).toMatch(/^invalid --min0: /);
  });
});

describe("sunswap add-liquidity — a malformed --recipient", () => {
  it.each(["TNotAnAddress", "0x742d35Cc6634C0532925a3b844Bc454e4438f44e"])(
    "refuses %s as invalid_address before any network call",
    (recipient) => {
      const error = recipientRefusal({
        protocol: "V3",
        token0: "TRX",
        token1: USDT,
        amount0: "10",
        recipient,
      });
      expect(error).toMatchObject({ code: "invalid_address" });
      expect(exitCodeOf(error)).toBe(2);
      expect(error.message).toMatch(/^invalid --recipient: /);
    },
  );

  it("accepts a well-formed TRON address", () => {
    expect(() =>
      parseInputSchema(recipientSchema, {
        protocol: "V3",
        token0: "TRX",
        token1: USDT,
        amount0: "10",
        recipient: "TM56HhEWoaw2UevQh86k9AUjJqj9QVvmFC",
      }),
    ).not.toThrow();
  });
});

const recipientSchema = composeRefines(
  sunswapAddLiquidityCommand.fields as ZodObject<ZodRawShape>,
  sunswapAddLiquidityCommand.refine,
);

function recipientRefusal(argv: Record<string, unknown>): CliError {
  try {
    parseInputSchema(recipientSchema, argv);
  } catch (error) {
    if (error instanceof CliError) return error;
    throw error;
  }
  throw new Error("expected a refusal");
}

describe("sunswap add-liquidity — --slippage", () => {
  const V3 = { protocol: "V3", token0: "TRX", token1: USDT, amount0: "10" };
  const V4 = { ...V3, protocol: "V4", fee: 500, tickSpacing: 10 };

  function accepted(argv: Record<string, unknown>): boolean {
    parseInputSchema(schema, argv);
    return true;
  }

  it.each(["0.0001", "0.05", "0.5"])("accepts %s on V3 and V4", (slippage) => {
    expect(accepted({ ...V3, slippage })).toBe(true);
    expect(accepted({ ...V4, slippage })).toBe(true);
  });

  it("accepts --slippage beside an explicit --min on V3", () => {
    expect(accepted({ ...V3, slippage: "0.01", min0: "0" })).toBe(true);
  });

  it.each(["0", "0.00001", "0.5001", "5%"])(
    "refuses %s as invalid_value, exit 2, before any network call",
    (slippage) => {
      const error = refusal({ ...V3, slippage });
      expect(error).toMatchObject({ code: "invalid_value" });
      expect(exitCodeOf(error)).toBe(2);
    },
  );

  it("refuses --slippage on V2 as invalid_option", () => {
    const error = refusal({ ...V3, protocol: "V2", token0: USDD, slippage: "0.01" });
    expect(error).toMatchObject({ code: "invalid_option" });
    expect(error.message).toMatch(/--slippage/);
  });

  it("still refuses --min0 on V4", () => {
    expect(refusal({ ...V4, min0: "0" })).toMatchObject({ code: "invalid_option" });
  });

  it("describes the default, bounds, override and versions", () => {
    const shape = (sunswapAddLiquidityCommand.fields as ZodObject<ZodRawShape>)
      .shape as unknown as Record<string, { description?: string }>;
    expect(shape.slippage!.description).toMatch(/0\.0001 to 0\.5.*V3.*default 0\.05.*V4.*V2/);
    expect(shape.min0!.description).toMatch(/exactly.*0 accepts any amount.*V3.*5%.*V4/);
  });
});
