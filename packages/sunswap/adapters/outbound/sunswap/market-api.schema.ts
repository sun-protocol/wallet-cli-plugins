// Preserve numeric literals as text; number coercion loses monetary precision.
import { z } from "@tron-walletcli/plugin-sdk/http";
import { isLosslessNumber } from "lossless-json";

// LosslessNumber and string inputs preserve digits; number inputs may already be rounded.
export const literal = z
  .union([z.string(), z.number(), z.custom<unknown>(isLosslessNumber)])
  .transform((value) => String(value));

const literalArray = z.array(literal);

// The service sends null for some absent fields; parse null as absent, keeping the field's type.
const absent = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === null ? undefined : value), schema.optional());

export const metaSchema = z
  .object({
    pageNo: absent(literal),
    pageSize: absent(literal),
    returnSize: absent(literal),
    sort: absent(z.string()),
    hasMore: absent(z.boolean()),
  })
  .loose();

export const rawPositionSchema = z
  .object({
    positionType: absent(z.string()),
    protocol: absent(z.string()),
    poolAddress: absent(z.string()),
    userAddress: absent(z.string()),
    poolFeeRate: absent(literal),
    tokenAddressList: absent(z.array(z.string())),
    userTokenAmountList: absent(literalArray),
    lpBalanceUsd: absent(literal),
    lpBalanceAmount: absent(literal),
    lpPriceUsd: absent(literal),
    nftTokenId: absent(literal),
    extraInfo: absent(z.record(z.string(), z.unknown())),
    poolShare: absent(literal),
    status: absent(z.string()),
    lpTokenSymbol: absent(z.string()),
    lpTokenName: absent(z.string()),
    lastActiveBlockTime: absent(z.string()),
    tokenNameList: absent(z.array(z.string())),
    tokenSymbolList: absent(z.array(z.string())),
    tokenDecimalList: absent(literalArray),
    tokenLogoList: absent(z.array(z.string())),
    tokenPriceUsdList: absent(literalArray),
  })
  .loose();

export const positionsResponseSchema = z
  .object({
    list: z.array(rawPositionSchema).default([]),
    meta: absent(metaSchema),
  })
  .loose();

export type RawPosition = z.infer<typeof rawPositionSchema>;
export type PositionsResponse = z.infer<typeof positionsResponseSchema>;

// Unpriced addresses may be absent or carry a zero price.
export const pricesResponseSchema = z.record(
  z.string(),
  z
    .object({
      quote: absent(
        z
          .object({
            USD: absent(
              z.object({ last_updated: absent(literal), price: absent(literal) }).loose(),
            ),
          })
          .loose(),
      ),
    })
    .loose(),
);

export const rawTokenSchema = z
  .object({
    protocol: absent(z.string()),
    tokenAddress: absent(z.string()),
    tokenName: absent(z.string()),
    tokenSymbol: absent(z.string()),
    tokenLogo: absent(z.string()),
    tokenDecimal: absent(literal),
    tokenPriceUsd: absent(literal),
    tokenPriceUsd1dRate: absent(literal),
    reserveUsd: absent(literal),
    reserveUsd1dRate: absent(literal),
    volumeUsd1d: absent(literal),
    volumeUsd1dRate: absent(literal),
    volumeUsd7d: absent(literal),
    volumeUsd7dRate: absent(literal),
    volumeUsd14d: absent(literal),
    transaction1d: absent(literal),
    transaction1dRate: absent(literal),
    transactionRecentTotal: absent(literal),
    relevantPoolAddressList: absent(z.array(z.string())),
    relevantProtocolList: absent(z.array(z.string())),
  })
  .loose();

export const tokensResponseSchema = z
  .object({
    list: z.array(rawTokenSchema).default([]),
    meta: absent(metaSchema),
  })
  .loose();

export type RawToken = z.infer<typeof rawTokenSchema>;

export type PricesResponse = z.infer<typeof pricesResponseSchema>;

export const rawPoolSchema = z
  .object({
    protocol: absent(z.string()),
    poolAddress: absent(z.string()),
    poolType: absent(z.string()),
    createBlockTimestamp: absent(literal),
    createTxHash: absent(z.string()),
    feeRate: absent(literal),
    protocolFeeRate: absent(literal),
    tokenAddressList: absent(z.array(z.string())),
    tokenAmountList: absent(literalArray),
    tokenAmountVol1dList: absent(literalArray),
    tokenNameList: absent(z.array(z.string())),
    tokenSymbolList: absent(z.array(z.string())),
    tokenDecimalList: absent(literalArray),
    tokenLogoList: absent(z.array(z.string())),
    tokenPriceUsdList: absent(literalArray),
    swapRateList: absent(literalArray),
    reserveUsd: absent(literal),
    reserveUsd1dRate: absent(literal),
    volumeUsd1d: absent(literal),
    volumeUsd1dRate: absent(literal),
    volumeUsd7d: absent(literal),
    volumeUsd7dRate: absent(literal),
    volumeUsd14d: absent(literal),
    feeUsd1d: absent(literal),
    farmApr: absent(literal),
    feeApr: absent(literal),
    totalApr: absent(literal),
    transaction1d: absent(literal),
    transaction1dRate: absent(literal),
    transactionRecentTotal: absent(literal),
    extraInfo: absent(z.record(z.string(), z.unknown())),
  })
  .loose();

export const poolsResponseSchema = z
  .object({
    list: z.array(rawPoolSchema).default([]),
    meta: absent(metaSchema),
  })
  .loose();

export const poolCountSchema = literal;

export type RawPool = z.infer<typeof rawPoolSchema>;
