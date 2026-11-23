import type { Host } from "@tron-walletcli/plugin-sdk";
import { validated } from "../../shared/adapters/inbound/validated.js";
import { SunPumpLaunchpadContracts } from "../../shared/adapters/outbound/sunpump/launchpad-contracts.js";
import { SunPumpMarketApi } from "./adapters/outbound/sunpump/market-api.js";
import { SunPumpLaunchApi } from "./adapters/outbound/sunpump/launch-api.js";
import { SunPumpMarketQueryService } from "./application/use-cases/market-query-service.js";
import { SunPumpTokenLaunchService } from "./application/use-cases/token-launch-service.js";
import { SunPumpCurveTradeService } from "./application/use-cases/curve-trade-service.js";
import { SUNPUMP_CAPABILITIES } from "./application/capabilities.js";
import { SUNPUMP_ERROR_CODES } from "./domain/errors.js";
import { sunpumpBuyCommand } from "./adapters/inbound/commands/buy.js";
import { sunpumpTokenListCommand } from "./adapters/inbound/commands/token-list.js";
import { sunpumpTokenInfoCommand } from "./adapters/inbound/commands/token-info.js";
import { sunpumpTokenSearchCommand } from "./adapters/inbound/commands/token-search.js";
import { sunpumpSellCommand } from "./adapters/inbound/commands/sell.js";
import { sunpumpLaunchCommand } from "./adapters/inbound/commands/launch.js";

export function register(host: Host): void {
  const { services } = host;
  const market = new SunPumpMarketQueryService(new SunPumpMarketApi());
  const launch = new SunPumpTokenLaunchService(new SunPumpLaunchApi(services.broadcastGuard));
  const curve = new SunPumpCurveTradeService(
    new SunPumpLaunchpadContracts(services.gateways),
    services.gateways,
    services.tronCalls,
    services.signing,
  );
  host.errorCodes(SUNPUMP_ERROR_CODES);
  host.capabilities(SUNPUMP_CAPABILITIES);
  const commands = [
    sunpumpBuyCommand(curve),
    sunpumpTokenListCommand(market),
    sunpumpTokenInfoCommand(market),
    sunpumpTokenSearchCommand(market),
    sunpumpSellCommand(curve),
    sunpumpLaunchCommand(launch),
  ];
  for (const command of commands) host.command(validated(command));
}
