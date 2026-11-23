import type { ErrorCodeEntry } from "@tron-walletcli/plugin-sdk/domain";

export const SUNSWAP_ERROR_CODES = {
  pool_not_found: { exit: 1, retry: "never", meaning: "no liquidity pool exists for that pair" },
  pool_already_exists: {
    exit: 1,
    retry: "never",
    meaning: "a liquidity pool already exists for that pool key, so it cannot be created",
  },
  position_not_found: {
    exit: 1,
    retry: "never",
    meaning: "no liquidity position with that id under that protocol",
  },
  no_matching_route: {
    exit: 1,
    retry: "same",
    meaning: "the route service found no path for that pair",
  },
  permit_mismatch: {
    exit: 1,
    retry: "never",
    meaning:
      "a Permit2 authorization did not match the swap it was planned for, so it was not signed",
  },
  router_call_mismatch: {
    exit: 1,
    retry: "never",
    meaning:
      "the encoded Universal Router call did not match the swap that was quoted, so it was not sent",
  },
} as const satisfies Record<string, ErrorCodeEntry>;
