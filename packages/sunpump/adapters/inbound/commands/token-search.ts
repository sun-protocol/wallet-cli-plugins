import { z } from "@tron-walletcli/plugin-sdk/cli";
import { allRefines } from "../../../../../shared/adapters/inbound/commands/shared.js";
import type { PluginFamilyHandler } from "@tron-walletcli/plugin-sdk/cli";
import type { SunCommand } from "../../../../../shared/adapters/inbound/command.js";
import type { SunPumpMarketQueryService } from "../../../application/use-cases/market-query-service.js";
import { TextFormatters } from "../render/index.js";
import {
  limitField,
  offsetField,
  orderByField,
  ORDER_BY_LIST,
  pageWindowRefine,
  sortField,
} from "./market-shared.js";

const fields = z.object({
  // A blank keyword returns the unfiltered catalogue.
  keyword: z
    .string()
    .refine((value) => value.trim() !== "", { message: "must not be empty" })
    .describe(
      "text to match against token symbols and names (partial, case-insensitive), or a full token contract address",
    ),
  onSunswap: z
    .boolean()
    .default(false)
    .describe("only tokens already listed on SunSwap (i.e. launched)"),
  twitterLaunch: z.boolean().default(false).describe("only tokens launched via Twitter"),
  sunAgentLaunch: z.boolean().default(false).describe("only tokens launched via a Sun agent"),
  orderBy: orderByField("market-cap"),
  sort: sortField,
  limit: limitField,
  offset: offsetField,
});

export const sunpumpTokenSearchCommand: SunCommand = {
  path: ["sunpump", "token-search"],
  network: "optional",
  wallet: "none",
  rejectsAccount: "token-search reads public launchpad data and is not about any account of yours",
  auth: "none",
  capability: "sunpump.market",
  summary: "Search SunPump tokens by symbol or name",
  description:
    "Search SunPump tokens by symbol or name, or by a full contract address.\n" +
    `Rank the matches with --order-by (${ORDER_BY_LIST}).\n\n` +
    "Symbols and names are NOT unique: a search routinely returns several tokens calling\n" +
    "themselves the same thing, of which at most one is the one meant. Check the Address column\n" +
    "before acting on a row.\n\n" +
    "The three filters combine as an intersection. There is no result total: the service reports\n" +
    "0 on every page, so a page shorter than --limit is the only end-of-results signal.",
  fields: fields,
  refine: allRefines(pageWindowRefine),
  positionals: [{ field: "keyword" }],
  examples: [
    { cmd: "wallet-cli sunpump token-search Knight" },
    { cmd: "wallet-cli sunpump token-search dog --on-sunswap" },
  ],
  formatText: TextFormatters.sunpumpTokenList,
};

export const sunpumpTokenSearchTronHandler = (
  service: SunPumpMarketQueryService,
): PluginFamilyHandler => ({
  run: async (ctx, net, input) =>
    service.tokenSearch(ctx.deadline, net, {
      keyword: input.keyword,
      orderBy: input.orderBy,
      sort: input.sort,
      onSunSwap: input.onSunswap,
      twitterLaunch: input.twitterLaunch,
      sunAgentLaunch: input.sunAgentLaunch,
      limit: input.limit,
      offset: input.offset,
    }),
});
