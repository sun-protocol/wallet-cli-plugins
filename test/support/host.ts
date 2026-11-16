// Host services built from the core classes and a test's fakes, as wallet-cli builds them.
import {
  systemWallClock,
  type PluginSigningService,
  type PluginTronCalls,
  type WallClock,
} from "@tron-walletcli/plugin-sdk/application";
import {
  PluginSigning,
  SigningService,
  TronContractCalls,
} from "@tron-walletcli/plugin-sdk/testing";

export function tronCalls(
  gateways: unknown,
  pipeline: unknown,
  now: WallClock = systemWallClock,
): PluginTronCalls {
  return new TronContractCalls(gateways as never, pipeline as never, now);
}

export function pluginSigning(signers: {
  assertCanSign?: (...args: never[]) => void;
  resolve?: (...args: never[]) => unknown;
}): PluginSigningService {
  return new PluginSigning(
    { assertCanSign: () => {}, resolve: () => ({}), ...signers } as never,
    new SigningService({} as never),
  ) as unknown as PluginSigningService;
}
