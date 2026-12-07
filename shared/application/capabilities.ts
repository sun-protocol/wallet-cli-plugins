import type {
  CapabilityPredicate,
  CapabilitySupport,
} from "@tron-walletcli/plugin-sdk/application";
import type { NetworkDescriptor } from "@tron-walletcli/plugin-sdk/domain";

// The host drops a plugin whose predicate throws; an invalid block reads as supported, so the
// command runs and reports the block as invalid_value.
export function predicate(supported: (network: NetworkDescriptor) => boolean): CapabilityPredicate {
  return (network): CapabilitySupport => {
    try {
      return supported(network) ? "supported" : "unsupported";
    } catch {
      return "supported";
    }
  };
}
