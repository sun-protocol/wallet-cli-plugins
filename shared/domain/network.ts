import {
  isTronNetwork,
  networkBlock,
  UsageError,
  type NetworkDescriptor,
} from "@tron-walletcli/plugin-sdk/domain";

export interface SunSwapNetworkConfig {
  readonly marketApiBaseUrl?: string;
  readonly routerApiBaseUrl?: string;
  readonly liquidity?: boolean;
}

export interface SunPumpNetworkConfig {
  readonly curve?: boolean;
  readonly apiBaseUrl?: string;
}

// SunSwap services by canonical network id.
export const SUNSWAP_NETWORK_DEFAULTS: Readonly<Record<string, SunSwapNetworkConfig>> = {
  "tron:728126428": {
    marketApiBaseUrl: "https://open.sun.io",
    routerApiBaseUrl: "https://open.sun.io/apiv2/quote/swap",
    liquidity: true,
  },
  // The market API serves mainnet data; Nile enables only contract-backed liquidity.
  "tron:3448148188": { liquidity: true },
};

// SunPump services by canonical network id.
export const SUNPUMP_NETWORK_DEFAULTS: Readonly<Record<string, SunPumpNetworkConfig>> = {
  "tron:728126428": {
    curve: true,
    // Omitting the endpoint would let the SDK fall back to mainnet tokens.
    apiBaseUrl: "https://api-v2.sunpump.meme/pump-api",
  },
};

// The user block is merged over the defaults field by field, so an explicit false wins. Throws
// invalid_value for a block that is not valid.
export function sunswapConfig(network: NetworkDescriptor): SunSwapNetworkConfig | undefined {
  return serviceConfig(network, "sunswap", SUNSWAP_NETWORK_DEFAULTS, SUNSWAP_RULES);
}

export function sunpumpConfig(network: NetworkDescriptor): SunPumpNetworkConfig | undefined {
  return serviceConfig(network, "sunpump", SUNPUMP_NETWORK_DEFAULTS, SUNPUMP_RULES);
}

// Both blocks, since a swap can use the SunPump curve.
export function assertSunConfigValid(network: NetworkDescriptor): void {
  sunswapConfig(network);
  sunpumpConfig(network);
}

// Whether the network has the SunSwap market API, which is also its price source.
export function hasSunSwapMarket(network: NetworkDescriptor): boolean {
  return Boolean(sunswapConfig(network)?.marketApiBaseUrl);
}

interface BlockRules {
  readonly urls: readonly string[];
  readonly switches: readonly string[];
  readonly retired: Readonly<Record<string, string>>;
}

const SUNSWAP_RULES: BlockRules = {
  urls: ["marketApiBaseUrl", "routerApiBaseUrl"],
  switches: ["liquidity"],
  retired: {
    contracts: "contract addresses now come from the SDK; set sunswap.liquidity: true instead",
  },
};

const SUNPUMP_RULES: BlockRules = {
  urls: ["apiBaseUrl"],
  switches: ["curve"],
  retired: {
    launchpad: "the launchpad address now comes from the SDK; set sunpump.curve: true instead",
  },
};

function serviceConfig<T>(
  network: NetworkDescriptor,
  name: string,
  defaults: Readonly<Record<string, T>>,
  rules: BlockRules,
): T | undefined {
  if (!isTronNetwork(network)) return undefined;
  const builtin = Object.hasOwn(defaults, network.id) ? defaults[network.id] : undefined;
  const block = networkBlock(network, name);
  if (!block.present) return builtin;
  const written: unknown = block.value;
  validBlock(network.id, name, written, rules);
  return { ...builtin, ...(written as object) } as T;
}

function validBlock(id: string, name: string, block: unknown, rules: BlockRules): void {
  if (typeof block !== "object" || block === null || Array.isArray(block)) {
    throw new UsageError("invalid_value", `network ${id} in config.yaml has an invalid ${name}`);
  }
  const fields = block as Record<string, unknown>;
  for (const [field, hint] of Object.entries(rules.retired)) {
    if (fields[field] !== undefined) {
      throw new UsageError(
        "invalid_value",
        `network ${id} in config.yaml has ${name}.${field}, which is no longer read: ${hint}`,
      );
    }
  }
  for (const field of rules.urls) {
    const value = fields[field];
    if (value === undefined) continue;
    if (typeof value !== "string" || !isHttpUrl(value)) {
      throw new UsageError(
        "invalid_value",
        `network ${id} in config.yaml has an invalid ${name}.${field}: expected an http(s) URL`,
      );
    }
  }
  for (const field of rules.switches) {
    const value = fields[field];
    if (value !== undefined && typeof value !== "boolean") {
      throw new UsageError(
        "invalid_value",
        `network ${id} in config.yaml has an invalid ${name}.${field}: expected true or false`,
      );
    }
  }
}

function isHttpUrl(value: string): boolean {
  try {
    const protocol = new URL(value).protocol;
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}
