import type { CapabilityPredicate } from "@tron-walletcli/plugin-sdk/application";
import { predicate } from "../../../shared/application/capabilities.js";
import { hasSunSwapMarket, sunpumpConfig, sunswapConfig } from "../../../shared/domain/network.js";

export const SUNSWAP_CAPABILITIES: Readonly<Record<string, CapabilityPredicate>> = {
  "sunswap.market": predicate(hasSunSwapMarket),
  // Contract liquidity can be available without a market API.
  "sunswap.liquidity": predicate((n) => sunswapConfig(n)?.liquidity === true),
  "sunswap.swap": predicate(
    (n) => sunpumpConfig(n)?.curve === true || Boolean(sunswapConfig(n)?.routerApiBaseUrl),
  ),
};
