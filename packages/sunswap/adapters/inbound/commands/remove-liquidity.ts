import { z } from "@tron-walletcli/plugin-sdk/cli";
import type { RefinementCtx } from "zod";
import { addressFieldsFor, Schemas } from "@tron-walletcli/plugin-sdk/cli";
import { allRefines } from "../../../../../shared/adapters/inbound/commands/shared.js";
import { slippageField } from "../../../../../shared/adapters/inbound/commands/slippage.js";
import {
  DEFAULT_SLIPPAGE,
  DEFAULT_SLIPPAGE_PERCENT,
  V2_MIN_PERCENT,
} from "./liquidity-defaults.js";
import type { ChainCommand } from "@tron-walletcli/plugin-sdk/cli";
import type { SunSwapRemoveLiquidityService } from "../../../application/use-cases/remove-liquidity-service.js";
import { TextFormatters } from "../render/index.js";
import { LEDGER_TRON_SETTINGS_NOTE, unsignedTxModeExclusive } from "@tron-walletcli/plugin-sdk/cli";
import { sunAmount } from "@tron-walletcli/plugin-sdk/domain";
import { DEFAULT_FEE_LIMIT_SUN } from "@tron-walletcli/plugin-sdk/domain";

const PROTOCOLS = ["V2", "V3", "V4"] as const;

const V4_ONLY = ["fee"] as const;

// V4 settles withdrawals to the signing account only.
const NOT_ON_V4 = ["recipient"] as const;

const fields = z.object({
  dryRun: z
    .boolean()
    .default(false)
    .describe("validate and estimate only — no password, no signature, no broadcast"),
  buildOnly: z
    .boolean()
    .default(false)
    .describe("emit the unsigned transactions in execution order without signing them"),
  protocol: z.string().describe("protocol version: V2, V3 or V4"),
  liquidity: z
    .string()
    .describe(
      "how much to withdraw: on V2 the LP tokens to burn, in whole tokens; on V3 and V4 the position's internal liquidity (not a token amount, see 'Liquidity' in the add-liquidity receipt)",
    ),
  token0: z
    .string()
    .optional()
    .describe(
      "one side of the pair, symbol or contract address (V2, and V4 where it is checked against the position)",
    ),
  token1: z.string().optional().describe("the other side of the pair, same rules (V2 and V4)"),
  positionId: z
    .string()
    .optional()
    .describe("the position to withdraw from; must be held by this account (V3 and V4)"),
  fee: z.coerce
    .number()
    .optional()
    .describe(
      "the pool's fee tier, checked against the one the position reports; it selects nothing (V4 only)",
    ),
  slippage: z
    .string()
    .optional()
    .describe(
      `decimal fraction in whole basis points, 0.0001 to 0.5, e.g. 0.01: each side without --min0/--min1 is floored at its estimated principal lowered by it; default ${DEFAULT_SLIPPAGE} (V3 and V4; refused on V2)`,
    ),
  min0: z
    .string()
    .optional()
    .describe(
      `least token0 to accept back, in whole tokens, encoded exactly and overriding --slippage for token0; 0 accepts any amount. Default V2 ${V2_MIN_PERCENT} of the expected amount, V3/V4 the estimate lowered by --slippage (${DEFAULT_SLIPPAGE_PERCENT})`,
    ),
  min1: z
    .string()
    .optional()
    .describe(
      `least token1 to accept back, same rules as --min0; default V2 ${V2_MIN_PERCENT} of the expected amount, V3/V4 the estimate lowered by --slippage (${DEFAULT_SLIPPAGE_PERCENT})`,
    ),
  recipient: z
    .string()
    .optional()
    .describe(
      "who receives the tokens; default the account. On V3 the collected fees go here too. Not accepted on V4",
    ),
  deadline: z.coerce
    .number()
    .optional()
    .describe("Unix seconds the transaction stops being valid; default 30 minutes from now"),
  feeLimit: Schemas.positiveIntString()
    .default(DEFAULT_FEE_LIMIT_SUN)
    .describe(
      "maximum energy fee to burn, in SUN; the dry run's estimate is a lower bound, so a limit set from it can fail",
    ),
});

function refuseFlagsOutsideScenario(value: Record<string, unknown>, ctx: RefinementCtx): void {
  const protocol = String(value.protocol).toUpperCase();
  if (!PROTOCOLS.includes(protocol as (typeof PROTOCOLS)[number])) {
    ctx.addIssue({
      code: "custom",
      path: ["protocol"],
      message: "must be V2, V3 or V4",
      params: { errorCode: "invalid_value" },
    });
    return;
  }
  // Report protocol mismatches before other scenario errors.
  if (protocol === "V2" && value.slippage !== undefined) {
    ctx.addIssue({
      code: "custom",
      path: ["slippage"],
      message: `is not accepted on V2; V2 floors default to ${V2_MIN_PERCENT} and --min0/--min1 set them`,
      params: { errorCode: "invalid_option" },
    });
  }
  if (protocol !== "V4") {
    for (const flag of V4_ONLY) {
      if (value[flag] !== undefined) {
        ctx.addIssue({
          code: "custom",
          path: [flag],
          message: `is a V4 flag and this withdrawal is ${protocol}`,
          params: { errorCode: "invalid_option" },
        });
      }
    }
  }
  if (protocol === "V4") {
    refuseV4Flags(value, ctx);
    return;
  }
  if (protocol === "V2") {
    if (value.positionId !== undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["positionId"],
        message: "is not accepted on V2; a V2 pool has no positions",
        params: { errorCode: "invalid_option" },
      });
    }
    for (const flag of ["token0", "token1"] as const) {
      if (value[flag] === undefined) {
        ctx.addIssue({
          code: "custom",
          path: [flag],
          message: "is required on V2",
          params: { errorCode: "missing_option" },
        });
      }
    }
    return;
  }
  if (value.positionId === undefined) {
    ctx.addIssue({
      code: "custom",
      path: ["positionId"],
      message: "is required on V3",
      params: { errorCode: "missing_option" },
    });
  }
  for (const flag of ["token0", "token1"] as const) {
    if (value[flag] !== undefined) {
      ctx.addIssue({
        code: "custom",
        path: [flag],
        message: "is not accepted on V3; the position already names the pair",
        params: { errorCode: "invalid_option" },
      });
    }
  }
}

// Require the pair for an on-chain cross-check against the selected position.
function refuseV4Flags(value: Record<string, unknown>, ctx: RefinementCtx): void {
  for (const flag of NOT_ON_V4) {
    if (value[flag] !== undefined) {
      ctx.addIssue({
        code: "custom",
        path: [flag],
        message:
          "is not accepted on V4; the withdrawal always settles to the signing account, and a flag that was accepted and ignored would say otherwise",
        params: { errorCode: "invalid_option" },
      });
    }
  }
  if (value.positionId === undefined) {
    ctx.addIssue({
      code: "custom",
      path: ["positionId"],
      message: "is required on V4",
      params: { errorCode: "missing_option" },
    });
  }
  for (const flag of ["token0", "token1"] as const) {
    if (value[flag] === undefined) {
      ctx.addIssue({
        code: "custom",
        path: [flag],
        message:
          "is required on V4 alongside --position-id; the pair is checked against the pair the position holds",
        params: { errorCode: "missing_option" },
      });
    }
  }
}

export const sunswapRemoveLiquidityCommand = (
  service: SunSwapRemoveLiquidityService,
): ChainCommand => ({
  path: ["sunswap", "remove-liquidity"],
  families: ["tron"],
  wallet: "optional",
  auth: "conditional",
  broadcasts: true,
  capability: "sunswap.liquidity",
  summary: "Withdraw liquidity from a pool",
  description:
    LEDGER_TRON_SETTINGS_NOTE +
    "Take liquidity back out of a SunSwap pool.\n\n" +
    "V2 burns LP tokens and returns both sides at the pool's current ratio. The LP token itself\n" +
    "is approved to the router for exactly the amount being burned — not the pair's two tokens.\n\n" +
    "V3 withdraws from a position you hold, and does it in ONE transaction: the principal and\n" +
    "the fees the position has accrued arrive together. Nothing is approved, because the position\n" +
    "manager already holds the NFT. The receipt's Received line is the total; -o json separates\n" +
    "the principal from the fees collected alongside it.\n\n" +
    "V4 withdraws from a position too, and is ONE call rather than a multicall: decreaseLiquidity\n" +
    "settles the pair itself — and, as on V3, the fees the position has accrued come out with the\n" +
    "principal, so more arrives than the estimate; -o json separates them as amount and feeAmount.\n" +
    "It needs BOTH --position-id and the pair — the position chooses the\n" +
    "pool, and --token0/--token1 are checked against what it holds, so a withdrawal from a position\n" +
    "you did not mean is refused rather than sent. The tokens always go to the signing account, so\n" +
    "--recipient is not accepted.\n\n" +
    `ON V3 AND V4 EACH SIDE HAS A FLOOR: the estimated principal lowered by --slippage, ${DEFAULT_SLIPPAGE_PERCENT} unless\n` +
    "you give one (0.0001 to 0.5). --min0/--min1 set that side's floor exactly instead, and 0\n" +
    "accepts any amount; a floor above the estimate is refused as slippage_exceeded before\n" +
    "anything is signed. On a V4 deposit --slippage raises a ceiling instead.\n\n" +
    "--liquidity MEANS DIFFERENT THINGS: on V2 it is LP tokens in whole units; on V3 and V4 it is\n" +
    "the position's internal liquidity, which is not a token amount — it is the Liquidity figure an\n" +
    "add-liquidity receipt reports.\n\n" +
    "--dry-run validates everything — the position, the balance, the amounts — without a\n" +
    "password, and works for a watch-only account.",
  exclusive: [unsignedTxModeExclusive],
  fields: fields,
  // Reject unsupported flags before validating recipient addresses.
  refine: allRefines(
    refuseFlagsOutsideScenario,
    slippageField(),
    addressFieldsFor("tron", "recipient"),
  ),
  examples: [
    {
      cmd: "wallet-cli sunswap remove-liquidity --protocol V2 --token0 USDT --token1 WTRX --liquidity 0.5 --dry-run",
    },
    {
      cmd: "wallet-cli sunswap remove-liquidity --protocol V3 --position-id 686 --liquidity 1000 --wait",
    },
    {
      cmd: "wallet-cli sunswap remove-liquidity --protocol V4 --position-id 12 --token0 TRX --token1 USDT --liquidity 1000 --dry-run",
    },
  ],
  formatText: TextFormatters.sunswapRemoveLiquidity,
  run: async (ctx, net, input) =>
    service.removeLiquidity(ctx, net, {
      protocol: String(input.protocol).toUpperCase(),
      liquidity: input.liquidity,
      ...(input.token0 === undefined ? {} : { token0: input.token0 }),
      ...(input.token1 === undefined ? {} : { token1: input.token1 }),
      ...(input.positionId === undefined ? {} : { positionId: input.positionId }),
      ...(input.min0 === undefined ? {} : { min0: input.min0 }),
      ...(input.min1 === undefined ? {} : { min1: input.min1 }),
      ...(input.recipient === undefined ? {} : { recipient: input.recipient }),
      ...(input.deadline === undefined ? {} : { deadline: input.deadline }),
      ...(input.fee === undefined ? {} : { fee: input.fee }),
      ...(input.slippage === undefined ? {} : { slippage: input.slippage }),
      ...(input.feeLimit === undefined ? {} : { feeLimit: sunAmount(input.feeLimit) }),
      ...(input.dryRun === undefined ? {} : { dryRun: input.dryRun }),
      ...(input.buildOnly === undefined ? {} : { buildOnly: input.buildOnly }),
    }),
});
