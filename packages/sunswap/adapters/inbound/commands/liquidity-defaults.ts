import { bipsToSlippage } from "../../../../../shared/domain/curve.js";
import {
  DEFAULT_LIQUIDITY_SLIPPAGE_BIPS,
  DEFAULT_V2_MIN_BASIS_POINTS,
} from "../../../domain/liquidity.js";

// Discovery text for the liquidity defaults, derived from the domain constants that the floors use.
export const DEFAULT_SLIPPAGE = bipsToSlippage(DEFAULT_LIQUIDITY_SLIPPAGE_BIPS);
export const DEFAULT_SLIPPAGE_PERCENT = `${DEFAULT_LIQUIDITY_SLIPPAGE_BIPS / 100}%`;
export const V2_MIN_PERCENT = `${Number(DEFAULT_V2_MIN_BASIS_POINTS) / 100}%`;
