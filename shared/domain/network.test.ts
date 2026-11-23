import { describe, expect, it } from "vitest";
import type { JsonValue, NetworkDescriptor } from "@tron-walletcli/plugin-sdk/domain";
import { assertSunConfigValid, hasSunSwapMarket, sunpumpConfig, sunswapConfig } from "./network.js";

const MAINNET = "tron:728126428";
const NILE = "tron:3448148188";
const SHASTA = "tron:2494104990";

// A network as the core hands it over: the blocks written in config.yaml, unmerged.
function net(id: string, extensions?: Record<string, JsonValue>): NetworkDescriptor {
  return {
    id,
    family: "tron",
    chainId: id.slice("tron:".length),
    nativeSymbol: "TRX",
    capabilities: [],
    ...(extensions === undefined ? {} : { extensions }),
  } as NetworkDescriptor;
}

describe("the SunSwap and SunPump network defaults", () => {
  it("ship the market API on mainnet and nowhere else", () => {
    expect(sunswapConfig(net(MAINNET))?.marketApiBaseUrl).toBe("https://open.sun.io");
    expect(sunswapConfig(net(NILE))?.marketApiBaseUrl).toBeUndefined();
    expect(sunswapConfig(net(SHASTA))).toBeUndefined();
    expect(hasSunSwapMarket(net(MAINNET))).toBe(true);
    expect(hasSunSwapMarket(net(NILE))).toBe(false);
  });

  it("ship liquidity on both TRON networks", () => {
    expect(sunswapConfig(net(MAINNET))?.liquidity).toBe(true);
    expect(sunswapConfig(net(NILE))).toEqual({ liquidity: true });
  });

  it("ship no SunPump block on Nile", () => {
    expect(sunpumpConfig(net(NILE))).toBeUndefined();
    expect(sunpumpConfig(net(MAINNET))?.curve).toBe(true);
  });

  it("do not apply to an EVM network", () => {
    const evm = { ...net(MAINNET), id: "eip155:1", family: "evm" } as NetworkDescriptor;
    expect(sunswapConfig(evm)).toBeUndefined();
    expect(sunpumpConfig(evm)).toBeUndefined();
  });
});

describe("a block written in config.yaml", () => {
  it("adds the market API to another network", () => {
    const nile = net(NILE, { sunswap: { marketApiBaseUrl: "https://nile.example.test" } });
    expect(sunswapConfig(nile)?.marketApiBaseUrl).toBe("https://nile.example.test");
  });

  it("is merged field by field over the defaults", () => {
    const mainnet = net(MAINNET, {
      sunswap: { routerApiBaseUrl: "https://router.example.test" },
      sunpump: { curve: false },
    });
    expect(sunswapConfig(mainnet)).toEqual({
      marketApiBaseUrl: "https://open.sun.io",
      routerApiBaseUrl: "https://router.example.test",
      liquidity: true,
    });
    expect(sunpumpConfig(mainnet)).toEqual({
      curve: false,
      apiBaseUrl: "https://api-v2.sunpump.meme/pump-api",
    });
    const nile = net(NILE, { sunswap: { routerApiBaseUrl: "https://router.example.test" } });
    expect(sunswapConfig(nile)).toEqual({
      routerApiBaseUrl: "https://router.example.test",
      liquidity: true,
    });
  });

  it("turns a default off only with an explicit false", () => {
    expect(sunswapConfig(net(NILE, { sunswap: { liquidity: false } }))).toEqual({
      liquidity: false,
    });
  });

  it("keeps the defaults when it is an empty mapping", () => {
    expect(sunswapConfig(net(MAINNET, { sunswap: {} }))).toEqual({
      marketApiBaseUrl: "https://open.sun.io",
      routerApiBaseUrl: "https://open.sun.io/apiv2/quote/swap",
      liquidity: true,
    });
  });

  it("is taken as written on a network with no defaults", () => {
    const shasta = net(SHASTA, { sunswap: { liquidity: true }, sunpump: { curve: true } });
    expect(sunswapConfig(shasta)).toEqual({ liquidity: true });
    expect(sunpumpConfig(shasta)).toEqual({ curve: true });
  });

  it("is accepted when well formed", () => {
    const nile = net(NILE, {
      sunswap: { routerApiBaseUrl: "https://router.example.test", liquidity: true },
      sunpump: { curve: true },
    });
    expect(() => assertSunConfigValid(nile)).not.toThrow();
    expect(sunpumpConfig(nile)).toEqual({ curve: true });
  });
});

describe("an invalid block", () => {
  const refusal = (extensions: Record<string, JsonValue>, id = MAINNET) => {
    try {
      assertSunConfigValid(net(id, extensions));
    } catch (error) {
      return error as { code: string; message: string };
    }
    throw new Error("the block was accepted");
  };

  it("is refused with invalid_value for a base URL that is not http(s)", () => {
    expect(refusal({ sunswap: { marketApiBaseUrl: "open.sun.io" } })).toMatchObject({
      code: "invalid_value",
      message: `network ${MAINNET} in config.yaml has an invalid sunswap.marketApiBaseUrl: expected an http(s) URL`,
    });
    expect(refusal({ sunswap: { routerApiBaseUrl: "ftp://open.sun.io" } }).message).toMatch(
      /invalid sunswap\.routerApiBaseUrl/,
    );
    expect(refusal({ sunpump: { apiBaseUrl: "htp://x" } }).message).toMatch(
      /invalid sunpump\.apiBaseUrl/,
    );
  });

  it("is refused for a switch that is not true or false", () => {
    expect(refusal({ sunswap: { liquidity: "yes" } }, NILE).message).toMatch(
      /invalid sunswap\.liquidity: expected true or false/,
    );
    expect(refusal({ sunpump: { curve: 1 } }, NILE).message).toMatch(
      /invalid sunpump\.curve: expected true or false/,
    );
  });

  it("is refused for the retired address fields, naming the switch that replaces each", () => {
    expect(refusal({ sunswap: { contracts: { v2Router: "T" } } }, NILE).message).toBe(
      `network ${NILE} in config.yaml has sunswap.contracts, which is no longer read: contract addresses now come from the SDK; set sunswap.liquidity: true instead`,
    );
    expect(refusal({ sunpump: { launchpad: "T" } }).message).toMatch(
      /sunpump\.launchpad, which is no longer read: .*sunpump\.curve: true/,
    );
  });

  it("is refused when it is not a mapping, or is empty", () => {
    expect(refusal({ sunswap: "https://open.sun.io" }).message).toBe(
      `network ${MAINNET} in config.yaml has an invalid sunswap`,
    );
    expect(refusal({ sunswap: null }, NILE).message).toMatch(/invalid sunswap$/);
    expect(refusal({ sunpump: null }).message).toMatch(/invalid sunpump$/);
    expect(refusal({ sunswap: [] }).message).toMatch(/invalid sunswap$/);
  });
});
