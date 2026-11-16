import type { CapabilityPredicate } from "@tron-walletcli/plugin-sdk/application";
import { predicate } from "../../../shared/application/capabilities.js";
import { sunpumpConfig } from "../../../shared/domain/network.js";

export const SUNPUMP_CAPABILITIES: Readonly<Record<string, CapabilityPredicate>> = {
  // Curve access requires explicit configuration, even when SDK addresses exist.
  "sunpump.curve": predicate((n) => sunpumpConfig(n)?.curve === true),
  "sunpump.market": predicate((n) => Boolean(sunpumpConfig(n)?.apiBaseUrl)),
  "sunpump.launch": predicate((n) => Boolean(sunpumpConfig(n)?.apiBaseUrl)),
};
