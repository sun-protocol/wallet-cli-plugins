import type { PluginHost } from "@tron-walletcli/plugin-sdk";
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
import {
  sunswapAddLiquidityCommand,
  sunswapAddLiquidityTronHandler,
} from "./adapters/inbound/commands/add-liquidity.js";
import {
  sunswapRemoveLiquidityCommand,
  sunswapRemoveLiquidityTronHandler,
} from "./adapters/inbound/commands/remove-liquidity.js";
import {
  sunswapCollectFeesCommand,
  sunswapCollectFeesTronHandler,
} from "./adapters/inbound/commands/collect-fees.js";
import { sunswapSwapCommand, sunswapSwapTronHandler } from "./adapters/inbound/commands/swap.js";
import {
  sunswapPositionListCommand,
  sunswapPositionListTronHandler,
} from "./adapters/inbound/commands/position-list.js";
import {
  sunswapPositionInfoCommand,
  sunswapPositionInfoTronHandler,
} from "./adapters/inbound/commands/position-info.js";
import {
  sunswapPoolListCommand,
  sunswapPoolListTronHandler,
} from "./adapters/inbound/commands/pool-list.js";
import {
  sunswapPoolSearchCommand,
  sunswapPoolSearchTronHandler,
} from "./adapters/inbound/commands/pool-search.js";
import {
  sunswapTokenListCommand,
  sunswapTokenListTronHandler,
} from "./adapters/inbound/commands/token-list.js";
import {
  sunswapTokenSearchCommand,
  sunswapTokenSearchTronHandler,
} from "./adapters/inbound/commands/token-search.js";
import { sunswapPriceCommand, sunswapPriceTronHandler } from "./adapters/inbound/commands/price.js";

export function register(host: PluginHost): void {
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
    () => Date.now(),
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
    () => Date.now(),
  );
  const collectFees = new SunSwapCollectFeesService(
    liquidity,
    services.tronCalls,
    services.signing,
    tokens,
    () => Date.now(),
  );
  const positionInfo = new SunSwapPositionInfoService(liquidity, market);
  const removeLiquidity = new SunSwapRemoveLiquidityService(
    liquidity,
    services.tronCalls,
    services.signing,
    tokens,
    () => Date.now(),
  );
  host.errorCodes(SUNSWAP_ERROR_CODES);
  host.capabilities(SUNSWAP_CAPABILITIES);
  const commands = [
    [sunswapAddLiquidityCommand, sunswapAddLiquidityTronHandler(addLiquidity)],
    [sunswapRemoveLiquidityCommand, sunswapRemoveLiquidityTronHandler(removeLiquidity)],
    [sunswapCollectFeesCommand, sunswapCollectFeesTronHandler(collectFees)],
    [sunswapSwapCommand, sunswapSwapTronHandler(swap)],
    [sunswapPositionListCommand, sunswapPositionListTronHandler(query)],
    [sunswapPositionInfoCommand, sunswapPositionInfoTronHandler(positionInfo)],
    [sunswapPoolListCommand, sunswapPoolListTronHandler(query)],
    [sunswapPoolSearchCommand, sunswapPoolSearchTronHandler(query)],
    [sunswapTokenListCommand, sunswapTokenListTronHandler(query)],
    [sunswapTokenSearchCommand, sunswapTokenSearchTronHandler(query)],
    [sunswapPriceCommand, sunswapPriceTronHandler(query)],
  ] as const;
  for (const [command, handler] of commands)
    host.command({ ...command, families: { tron: validated(handler) } });
}
