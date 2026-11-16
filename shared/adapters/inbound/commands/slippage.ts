import { inputRef } from "@tron-walletcli/plugin-sdk/domain";
import type { z } from "@tron-walletcli/plugin-sdk/cli";
import { slippageToBips } from "../../../domain/curve.js";

// Reject invalid slippage before network I/O can mask the input error.
export function slippageField(
  field = "slippage",
): (value: Record<string, unknown>, ctx: z.RefinementCtx) => void {
  return (value, ctx) => {
    const given = value[field];
    if (typeof given !== "string") return;
    try {
      slippageToBips(given, inputRef(field));
    } catch (error) {
      ctx.addIssue({
        code: "custom",
        path: [field],
        message: error instanceof Error ? error.message.replace(`${field} `, "") : "is not usable",
        params: { errorCode: "invalid_value" },
      });
    }
  };
}
