import type { DispatchCheck } from "@tron-walletcli/plugin-sdk/application";
import { ChainError } from "@tron-walletcli/plugin-sdk/domain";
import { fetchBounded, rateLimitDetails } from "@tron-walletcli/plugin-sdk/http";

type FetchFunction = typeof globalThis.fetch;

// A fetch hook for SDK clients: the dispatch check, no redirects, the size bound, and 429 as
// provider_rate_limited, thrown before the SDK can discard the response headers.
export function serviceFetch(options: {
  readonly service: string;
  readonly check: DispatchCheck;
  readonly fetchImpl?: FetchFunction;
  readonly maxBytes?: number;
}): FetchFunction {
  const { service, check, fetchImpl = globalThis.fetch, maxBytes } = options;
  const limited: FetchFunction = async (input, init) => {
    const response = await fetchImpl(input, init);
    if (response.status !== 429) return response;
    await response.body?.cancel().catch(() => {});
    throw new ChainError(
      "provider_rate_limited",
      `${service} rate limit exceeded`,
      rateLimitDetails(response.headers),
    );
  };
  return (input, init) =>
    fetchBounded(limited, input, { ...init, redirect: "error" }, check, maxBytes);
}
