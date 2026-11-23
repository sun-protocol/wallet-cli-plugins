import type { ErrorCodeEntry } from "@tron-walletcli/plugin-sdk/domain";

export const SUNPUMP_ERROR_CODES = {
  launchpad_token_not_found: {
    exit: 1,
    retry: "never",
    meaning: "that address is not a SunPump token on this network",
  },
  launchpad_trading_closed: {
    exit: 1,
    retry: "never",
    meaning: "the token's bonding curve is closed: it is awaiting launch, or has already launched",
  },
  launch_outcome_unknown: {
    exit: 1,
    retry: "never",
    meaning: "a token launch may have created a token, but no token came back to say so",
  },
} as const satisfies Record<string, ErrorCodeEntry>;
