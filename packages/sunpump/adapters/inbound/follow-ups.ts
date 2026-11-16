import { SUNPUMP_SWAP_ON_SUNSWAP } from "../../application/follow-ups.js";

export const SUNPUMP_FOLLOW_UPS: Readonly<Record<string, (subject?: string) => string>> = {
  "sunpump-token-search": (symbol) =>
    `sunpump token-search ${JSON.stringify(symbol ?? "<symbol>")}`,
  [SUNPUMP_SWAP_ON_SUNSWAP]: () => "sunswap swap",
};
