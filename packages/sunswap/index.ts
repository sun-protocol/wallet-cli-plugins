import {
  PLUGIN_API_REVISION,
  PLUGIN_API_VERSION,
  type PluginDefinition,
} from "@tron-walletcli/plugin-sdk";
import { validated } from "../../shared/adapters/inbound/validated.js";
import { SunPumpLaunchpadContracts } from "../../shared/adapters/outbound/sunpump/launchpad-contracts.js";
import { SunSwapMarketApi } from "./adapters/outbound/sunswap/market-api.js";
import { SunSwapLiquidityContracts } from "./adapters/outbound/sunswap/liquidity-contracts.js";
import { SunSwapRouterApi } from "./adapters/outbound/sunswap/router-api.js";
import { SunSwapRouterPlanner } from "./adapters/outbound/sunswap/router-plan.js";
import { SunSwapTokenResolver } from "./application/services/sunswap-token-resolver.js";
import { SunSwapMarketQueryService } from "./application/use-cases/market-query-service.js";
import { SunSwapLiquidityService } from "./application/use-cases/liquidity-service.js";
import { SunSwapSwapService } from "./application/use-cases/swap-service.js";
import { SunSwapCollectFeesService } from "./application/use-cases/collect-fees-service.js";
import { SunSwapPositionInfoService } from "./application/use-cases/position-info-service.js";
import { SunSwapRemoveLiquidityService } from "./application/use-cases/remove-liquidity-service.js";
import { SUNSWAP_CAPABILITIES } from "./application/capabilities.js";
import { SUNSWAP_ERROR_CODES } from "./domain/errors.js";
import { SUNSWAP_FOLLOW_UPS } from "./adapters/inbound/follow-ups.js";
import {
  sunswapAddLiquiditySpec,
  sunswapAddLiquidityTronBinding,
} from "./adapters/inbound/commands/add-liquidity.js";
import {
  sunswapRemoveLiquiditySpec,
  sunswapRemoveLiquidityTronBinding,
} from "./adapters/inbound/commands/remove-liquidity.js";
import {
  sunswapCollectFeesSpec,
  sunswapCollectFeesTronBinding,
} from "./adapters/inbound/commands/collect-fees.js";
import { sunswapSwapSpec, sunswapSwapTronBinding } from "./adapters/inbound/commands/swap.js";
import {
  sunswapPositionListSpec,
  sunswapPositionListTronBinding,
} from "./adapters/inbound/commands/position-list.js";
import {
  sunswapPositionInfoSpec,
  sunswapPositionInfoTronBinding,
} from "./adapters/inbound/commands/position-info.js";
import {
  sunswapPoolListSpec,
  sunswapPoolListTronBinding,
} from "./adapters/inbound/commands/pool-list.js";
import {
  sunswapPoolSearchSpec,
  sunswapPoolSearchTronBinding,
} from "./adapters/inbound/commands/pool-search.js";
import {
  sunswapTokenListSpec,
  sunswapTokenListTronBinding,
} from "./adapters/inbound/commands/token-list.js";
import {
  sunswapTokenSearchSpec,
  sunswapTokenSearchTronBinding,
} from "./adapters/inbound/commands/token-search.js";
import { sunswapPriceSpec, sunswapPriceTronBinding } from "./adapters/inbound/commands/price.js";

const sunswap: PluginDefinition = {
  name: "sunswap",
  version: "1.0.0",
  apiVersion: PLUGIN_API_VERSION,
  apiRevision: PLUGIN_API_REVISION,
  groups: [
    {
      name: "sunswap",
      summary: "Swap, manage liquidity, and look up pools, positions and prices on SunSwap",
      description:
        "Add, remove and collect fees on SunSwap liquidity, and look up pools, positions and prices.",
      families: ["tron"],
    },
  ],
  register(host) {
    const { services } = host;
    const market = new SunSwapMarketApi();
    const liquidity = new SunSwapLiquidityContracts(services.gateways);
    const launchpad = new SunPumpLaunchpadContracts(services.gateways);
    // One planner serves as both the router executor and the Permit2 port.
    const planner = new SunSwapRouterPlanner(services.gateways);
    const aliases = services.networks.aliases();
    const tokens = new SunSwapTokenResolver(services.tokens, aliases);
    const query = new SunSwapMarketQueryService(market, services.tokens, aliases, tokens);
    const addLiquidity = new SunSwapLiquidityService(
      liquidity,
      services.tronCalls,
      tokens,
      planner,
      services.signing,
      () => services.clock.now(),
    );
    const swap = new SunSwapSwapService(
      launchpad,
      services.gateways,
      services.tronCalls,
      tokens,
      new SunSwapRouterApi(),
      liquidity,
      planner,
      planner,
      services.signing,
      () => services.clock.now(),
    );
    const collectFees = new SunSwapCollectFeesService(
      liquidity,
      services.tronCalls,
      services.signing,
      tokens,
      () => services.clock.now(),
    );
    const positionInfo = new SunSwapPositionInfoService(liquidity, market);
    const removeLiquidity = new SunSwapRemoveLiquidityService(
      liquidity,
      services.tronCalls,
      services.signing,
      tokens,
      () => services.clock.now(),
    );
    host.errorCodes(SUNSWAP_ERROR_CODES);
    host.capabilities(SUNSWAP_CAPABILITIES);
    host.followUps(SUNSWAP_FOLLOW_UPS);
    const commands = [
      [sunswapAddLiquiditySpec, sunswapAddLiquidityTronBinding(addLiquidity)],
      [sunswapRemoveLiquiditySpec, sunswapRemoveLiquidityTronBinding(removeLiquidity)],
      [sunswapCollectFeesSpec, sunswapCollectFeesTronBinding(collectFees)],
      [sunswapSwapSpec, sunswapSwapTronBinding(swap)],
      [sunswapPositionListSpec, sunswapPositionListTronBinding(query)],
      [sunswapPositionInfoSpec, sunswapPositionInfoTronBinding(positionInfo)],
      [sunswapPoolListSpec, sunswapPoolListTronBinding(query)],
      [sunswapPoolSearchSpec, sunswapPoolSearchTronBinding(query)],
      [sunswapTokenListSpec, sunswapTokenListTronBinding(query)],
      [sunswapTokenSearchSpec, sunswapTokenSearchTronBinding(query)],
      [sunswapPriceSpec, sunswapPriceTronBinding(query)],
    ] as const;
    for (const [spec, binding] of commands) host.chainCommand(spec, "tron", validated(binding));
  },
};

export default sunswap;
