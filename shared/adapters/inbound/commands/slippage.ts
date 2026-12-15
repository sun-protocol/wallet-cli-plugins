import type { z } from "@tron-walletcli/plugin-sdk/cli";
import { slippageToBips } from "../../../domain/curve.js";

// Reject invalid slippage before network I/O can mask the input error.
export function slippageField(): (value: Record<string, unknown>, ctx: z.RefinementCtx) => void {
  return (value, ctx) => {
    const given = value.slippage;
    if (typeof given !== "string") return;
    try {
      slippageToBips(given);
    } catch (error) {
      ctx.addIssue({
        code: "custom",
        path: ["slippage"],
        message:
          error instanceof Error ? error.message.replace("--slippage ", "") : "is not usable",
        params: { errorCode: "invalid_value" },
      });
    }
  };
}
