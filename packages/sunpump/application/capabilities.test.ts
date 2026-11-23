import { describe, expect, it } from "vitest";
import type { JsonValue, NetworkDescriptor } from "@tron-walletcli/plugin-sdk/domain";
import { SUNPUMP_CAPABILITIES } from "./capabilities.js";
import { sunpumpApiBaseUrl } from "../adapters/outbound/sunpump/api-transport.js";
import { SunPumpLaunchpadContracts } from "../../../shared/adapters/outbound/sunpump/launchpad-contracts.js";

const tron = (id: string, extensions?: Record<string, JsonValue>): NetworkDescriptor =>
  ({
    id,
    family: "tron",
    chainId: id.slice("tron:".length),
    nativeSymbol: "TRX",
    capabilities: [],
    ...(extensions === undefined ? {} : { extensions }),
  }) as NetworkDescriptor;

// The adapter checks that refuse a network without any I/O.
const ADAPTER_GATES: Record<string, (network: NetworkDescriptor) => void> = {
  "sunpump.market": (n) => sunpumpApiBaseUrl(n),
  "sunpump.launch": (n) => sunpumpApiBaseUrl(n),
  "sunpump.curve": (n) => new SunPumpLaunchpadContracts({} as never).launchpadAddress(n),
};

const NETWORKS = [
  tron("tron:728126428"),
  tron("tron:3448148188"),
  tron("tron:2494104990"),
  tron("tron:728126428", { sunpump: { curve: false } }),
  tron("tron:3448148188", { sunpump: { apiBaseUrl: "https://pump.example.test", curve: true } }),
];

describe("SunPump capabilities", () => {
  it("are on for mainnet only by default", () => {
    for (const key of Object.keys(SUNPUMP_CAPABILITIES)) {
      expect(SUNPUMP_CAPABILITIES[key]!(tron("tron:728126428"))).toBe("supported");
      expect(SUNPUMP_CAPABILITIES[key]!(tron("tron:3448148188"))).toBe("unsupported");
    }
  });

  it.each(NETWORKS.flatMap((n) => Object.keys(ADAPTER_GATES).map((key) => [key, n] as const)))(
    "%s agrees with its adapter gate",
    (key, network) => {
      const supported = SUNPUMP_CAPABILITIES[key]!(network) === "supported";
      if (supported) expect(() => ADAPTER_GATES[key]!(network)).not.toThrow();
      else expect(() => ADAPTER_GATES[key]!(network)).toThrow(/unsupported|no SunPump/);
    },
  );
});
