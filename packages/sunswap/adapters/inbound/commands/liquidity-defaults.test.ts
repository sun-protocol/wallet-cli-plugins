import { describe, expect, it } from "vitest";
import {
  DEFAULT_SLIPPAGE,
  DEFAULT_SLIPPAGE_PERCENT,
  V2_MIN_PERCENT,
} from "./liquidity-defaults.js";
import { sunswapAddLiquidityCommand } from "./add-liquidity.js";
import { sunswapRemoveLiquidityCommand } from "./remove-liquidity.js";

describe("liquidity discovery defaults", () => {
  it("reads the domain constants as a decimal and as percentages", () => {
    expect(DEFAULT_SLIPPAGE).toBe("0.05");
    expect(DEFAULT_SLIPPAGE_PERCENT).toBe("5%");
    expect(V2_MIN_PERCENT).toBe("95%");
  });

  it.each([
    ["add-liquidity", sunswapAddLiquidityCommand({} as never)],
    ["remove-liquidity", sunswapRemoveLiquidityCommand({} as never)],
  ])("are what %s shows in its options and help", (_name, command) => {
    const shape = (command.fields as unknown as { shape: Record<string, { description?: string }> })
      .shape;
    expect(shape.slippage!.description).toContain(`default ${DEFAULT_SLIPPAGE}`);
    expect(shape.min0!.description).toContain(`(${DEFAULT_SLIPPAGE_PERCENT})`);
    expect(shape.min0!.description).toContain(`V2 ${V2_MIN_PERCENT}`);
    expect(command.description).toContain(`${DEFAULT_SLIPPAGE_PERCENT} unless`);
  });
});
