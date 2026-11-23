import { describe, expect, it } from "vitest";
import type { JsonValue, NetworkDescriptor } from "@tron-walletcli/plugin-sdk/domain";
import { SUNSWAP_CAPABILITIES } from "./capabilities.js";

const tron = (id: string, extensions?: Record<string, JsonValue>): NetworkDescriptor =>
  ({
    id,
    family: "tron",
    chainId: id.slice("tron:".length),
    nativeSymbol: "TRX",
    capabilities: [],
    ...(extensions === undefined ? {} : { extensions }),
  }) as NetworkDescriptor;
const evm = { id: "eip155:1", family: "evm", chainId: "1", capabilities: [] } as never;
const support = (key: string, network: NetworkDescriptor) => SUNSWAP_CAPABILITIES[key]!(network);

describe("SunSwap capabilities", () => {
  it("are unsupported on an EVM network", () => {
    for (const key of Object.keys(SUNSWAP_CAPABILITIES))
      expect(support(key, evm)).toBe("unsupported");
  });

  it("follow the builtin networks", () => {
    expect(support("sunswap.market", tron("tron:728126428"))).toBe("supported");
    expect(support("sunswap.market", tron("tron:3448148188"))).toBe("unsupported");
    expect(support("sunswap.liquidity", tron("tron:3448148188"))).toBe("supported");
    expect(support("sunswap.liquidity", tron("tron:2494104990"))).toBe("unsupported");
    expect(support("sunswap.swap", tron("tron:728126428"))).toBe("supported");
    expect(support("sunswap.swap", tron("tron:3448148188"))).toBe("unsupported");
  });

  it("allow a swap through either the curve or the router", () => {
    expect(support("sunswap.swap", tron("tron:1", { sunpump: { curve: true } }))).toBe("supported");
    expect(
      support("sunswap.swap", tron("tron:1", { sunswap: { routerApiBaseUrl: "https://r" } })),
    ).toBe("supported");
    expect(support("sunswap.swap", tron("tron:1"))).toBe("unsupported");
  });

  it("read an explicit false over a default", () => {
    expect(
      support("sunswap.liquidity", tron("tron:3448148188", { sunswap: { liquidity: false } })),
    ).toBe("unsupported");
  });
});
