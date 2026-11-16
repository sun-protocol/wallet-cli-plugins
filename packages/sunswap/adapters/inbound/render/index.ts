import { withTokenBookNotes } from "@tron-walletcli/plugin-sdk/cli";
import { SunSwapFormatters } from "./sunswap.js";
import { SunSwapLiquidityFormatters } from "./sunswap-liquidity.js";
import { SunSwapRemoveLiquidityFormatters } from "./sunswap-remove-liquidity.js";
import { SunSwapCollectFeesFormatters } from "./sunswap-collect-fees.js";
import { SunSwapSwapFormatters } from "./sunswap-swap.js";

export const TextFormatters = {
  ...SunSwapFormatters,
  // Token-book notes identify user-resolved tokens omitted from the receipt rows.
  sunswapLiquidity: withTokenBookNotes(SunSwapLiquidityFormatters.sunswapLiquidity),
  sunswapRemoveLiquidity: withTokenBookNotes(
    SunSwapRemoveLiquidityFormatters.sunswapRemoveLiquidity,
  ),
  sunswapCollectFees: withTokenBookNotes(SunSwapCollectFeesFormatters.sunswapCollectFees),
  ...SunSwapSwapFormatters,
};
