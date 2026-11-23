import { SunPumpTradeFormatters } from "./sunpump-trade.js";
import { SunPumpMarketFormatters } from "./sunpump-market.js";
import { SunPumpLaunchFormatters } from "./sunpump-launch.js";

export const TextFormatters = {
  ...SunPumpTradeFormatters,
  ...SunPumpMarketFormatters,
  ...SunPumpLaunchFormatters,
};
