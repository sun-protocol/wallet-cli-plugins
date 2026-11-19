// Host services built from the core classes and a test's fakes, as wallet-cli builds them.
import type { SigningService, TronCalls } from "@tron-walletcli/plugin-sdk/application";
import {
  HostSigning,
  SigningService as CoreSigningService,
  TronContractCalls,
} from "@tron-walletcli/plugin-sdk/testing";

export function tronCalls(
  gateways: unknown,
  pipeline: unknown,
  now: () => number = () => Date.now(),
): TronCalls {
  return new TronContractCalls(gateways as never, pipeline as never, now);
}

export function pluginSigning(signers: {
  assertCanSign?: (...args: never[]) => void;
  resolve?: (...args: never[]) => unknown;
}): SigningService {
  return new HostSigning(
    { assertCanSign: () => {}, resolve: () => ({}), ...signers } as never,
    new CoreSigningService({} as never),
  ) as unknown as SigningService;
}
