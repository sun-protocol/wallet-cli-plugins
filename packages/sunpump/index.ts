import {
  PLUGIN_API_REVISION,
  PLUGIN_API_VERSION,
  type PluginDefinition,
} from "@tron-walletcli/plugin-sdk";
import { validated } from "../../shared/adapters/inbound/validated.js";
import { SunPumpLaunchpadContracts } from "../../shared/adapters/outbound/sunpump/launchpad-contracts.js";
import { SunPumpMarketApi } from "./adapters/outbound/sunpump/market-api.js";
import { SunPumpLaunchApi } from "./adapters/outbound/sunpump/launch-api.js";
import { SunPumpMarketQueryService } from "./application/use-cases/market-query-service.js";
import { SunPumpTokenLaunchService } from "./application/use-cases/token-launch-service.js";
import { SunPumpCurveTradeService } from "./application/use-cases/curve-trade-service.js";
import { SUNPUMP_CAPABILITIES } from "./application/capabilities.js";
import { SUNPUMP_ERROR_CODES } from "./domain/errors.js";
import { SUNPUMP_FOLLOW_UPS } from "./adapters/inbound/follow-ups.js";
import { sunpumpBuySpec, sunpumpBuyTronBinding } from "./adapters/inbound/commands/buy.js";
import {
  sunpumpTokenListSpec,
  sunpumpTokenListTronBinding,
} from "./adapters/inbound/commands/token-list.js";
import {
  sunpumpTokenInfoSpec,
  sunpumpTokenInfoTronBinding,
} from "./adapters/inbound/commands/token-info.js";
import {
  sunpumpTokenSearchSpec,
  sunpumpTokenSearchTronBinding,
} from "./adapters/inbound/commands/token-search.js";
import { sunpumpSellSpec, sunpumpSellTronBinding } from "./adapters/inbound/commands/sell.js";
import { sunpumpLaunchSpec, sunpumpLaunchTronBinding } from "./adapters/inbound/commands/launch.js";

const sunpump: PluginDefinition = {
  name: "sunpump",
  version: "1.0.0",
  apiVersion: PLUGIN_API_VERSION,
  apiRevision: PLUGIN_API_REVISION,
  groups: [
    {
      name: "sunpump",
      summary: "Create and trade tokens on the SunPump bonding curve",
      description:
        "Buy and sell SunPump tokens on their bonding curve, before they launch onto SunSwap.",
      families: ["tron"],
    },
  ],
  register(host) {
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
    host.followUps(SUNPUMP_FOLLOW_UPS);
    const commands = [
      [sunpumpBuySpec, sunpumpBuyTronBinding(curve)],
      [sunpumpTokenListSpec, sunpumpTokenListTronBinding(market)],
      [sunpumpTokenInfoSpec, sunpumpTokenInfoTronBinding(market)],
      [sunpumpTokenSearchSpec, sunpumpTokenSearchTronBinding(market)],
      [sunpumpSellSpec, sunpumpSellTronBinding(curve)],
      [sunpumpLaunchSpec, sunpumpLaunchTronBinding(launch)],
    ] as const;
    for (const [spec, binding] of commands) host.chainCommand(spec, "tron", validated(binding));
  },
};

export default sunpump;
