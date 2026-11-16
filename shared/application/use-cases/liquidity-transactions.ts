import type { ExecutionDeadline } from "@tron-walletcli/plugin-sdk/application";
import { requestDispatchCheck } from "@tron-walletcli/plugin-sdk/application";
import { type Sun, baseUnitAmount, type BaseUnits } from "@tron-walletcli/plugin-sdk/domain";
import type {
  FeeReport,
  NetworkDescriptor,
  TronFeeReport,
  TxOutcome,
} from "@tron-walletcli/plugin-sdk/domain";
import type { TransactionScope } from "@tron-walletcli/plugin-sdk/application";
import type { TokenFacts } from "../ports/liquidity.js";
import type { ApprovalCapablePort, ApprovalDomain } from "../contracts/approval.js";
import type {
  ContractCallPayload,
  PluginSigningService,
  PluginTronCalls,
  TronCallOptions,
} from "@tron-walletcli/plugin-sdk/application";
import { outcomeData, type ResolvedTransactionMode } from "@tron-walletcli/plugin-sdk/application";
import {
  ChainError,
  classifyError,
  errorMessage,
  ExecutionError,
  UsageError,
} from "@tron-walletcli/plugin-sdk/domain";
import { isUnlimitedAllowance } from "@tron-walletcli/plugin-sdk/domain";

export interface ApprovalPlan {
  readonly token: string;
  readonly symbol: string;
  readonly decimals: number;
  readonly spender: string;
  // May be unlimited.
  readonly amount: BaseUnits;
  readonly isUnlimited: boolean;
  readonly currentAllowance: BaseUnits;
}

export type FeeCoverage = "all" | "approvals" | "none";

export interface SideAmount {
  // To grant when allowance is insufficient; defaults to amount.
  readonly approvalAmount?: BaseUnits;
  readonly facts: TokenFacts;
  readonly amount: string;
}

const FEE_NOT_YET_ESTIMABLE: TronFeeReport = {
  feeModel: "tron-resource",
  note: "not estimable until the approval is on-chain",
};

// Bind approval construction and allowance reads to the same protocol.
export class LiquidityTransactions<D extends ApprovalDomain = ApprovalDomain> {
  constructor(
    private readonly liquidity: ApprovalCapablePort & { readonly approvalDomain: D },
    private readonly calls: PluginTronCalls,
    private readonly signing: Pick<PluginSigningService, "assertCanSign">,
  ) {}

  assertCanSign(scope: TransactionScope): void {
    this.signing.assertCanSign(scope.activeAccount, "tron");
  }

  // Pending approvals prevent building or estimating the main call in a dry run.
  async priceWithoutSending(
    scope: TransactionScope,
    network: NetworkDescriptor,
    approvals: readonly ApprovalPlan[],
    main: ContractCallPayload,
    mode: ResolvedTransactionMode,
    feeLimit: Sun | undefined,
  ): Promise<{ fee: FeeReport; feeCovers: FeeCoverage }> {
    if (approvals.length === 0) {
      const outcome = await this.run(scope, network, main, { mode, estimable: true, feeLimit });
      return { fee: outcomeFee(outcome), feeCovers: "all" };
    }
    const fees: FeeReport[] = [];
    for (const approval of approvals) {
      const outcome = await this.run(scope, network, this.approvalPayload(network, approval), {
        mode,
        estimable: true,
        feeLimit,
      });
      fees.push(outcomeFee(outcome));
    }
    return { fee: sumEnergyFees(fees), feeCovers: "approvals" };
  }

  async priceApprovals(
    scope: TransactionScope,
    network: NetworkDescriptor,
    approvals: readonly ApprovalPlan[],
    mode: ResolvedTransactionMode,
    feeLimit: Sun | undefined,
  ): Promise<{ fee: FeeReport; feeCovers: FeeCoverage; feeUnavailableReason: string }> {
    const fees: FeeReport[] = [];
    for (const approval of approvals) {
      const outcome = await this.run(scope, network, this.approvalPayload(network, approval), {
        mode,
        estimable: true,
        feeLimit,
      });
      fees.push(outcomeFee(outcome));
    }
    const reason =
      "the main transaction cannot be estimated until the Permit2 authorization is signed";
    return {
      fee: fees.length ? sumEnergyFees(fees) : { feeModel: "tron-resource", note: reason },
      feeCovers: fees.length ? "approvals" : "none",
      feeUnavailableReason: reason,
    };
  }

  // Returned transactions must be signed and broadcast in order.
  async buildOnly(
    scope: TransactionScope,
    network: NetworkDescriptor,
    approvals: readonly ApprovalPlan[],
    main: ContractCallPayload,
    mode: ResolvedTransactionMode,
    feeLimit: Sun | undefined,
  ): Promise<Record<string, unknown>> {
    // Allow time for offline approval signing and confirmation; preserve explicit expiration.
    if (approvals.length > 0) mode = { ...mode, expiration: mode.expiration ?? 3_600_000 };
    const built: TxOutcome[] = [];
    for (const approval of approvals) {
      built.push(
        await this.run(scope, network, this.approvalPayload(network, approval), {
          mode,
          estimable: true,
          feeLimit,
        }),
      );
    }
    const outcome = await this.run(scope, network, main, {
      mode,
      estimable: approvals.length === 0,
      feeLimit,
    });

    if (approvals.length === 0) {
      return { ...outcomeData(outcome), feeCovers: "all" satisfies FeeCoverage };
    }
    return {
      mode: "build-only",
      transactions: [
        ...built.map((entry) => ({ purpose: "approval" as const, ...builtTx(entry) })),
        { purpose: "main" as const, ...builtTx(outcome) },
      ],
      fee: sumEnergyFees(built.map(outcomeFee)),
      feeCovers: "approvals" satisfies FeeCoverage,
    };
  }

  // Confirm and re-read each approval before sending dependent transactions.
  async withApprovals<T>(
    scope: TransactionScope,
    network: NetworkDescriptor,
    approvals: readonly ApprovalPlan[],
    owner: string,
    mode: ResolvedTransactionMode,
    feeLimit: Sun | undefined,
    action: (approvalTxIds: string[]) => Promise<T>,
  ): Promise<T> {
    const txIds = await this.sendApprovals(scope, network, approvals, owner, mode, feeLimit);
    try {
      return await action(txIds);
    } catch (error) {
      throw approvalProgressError(error, txIds);
    }
  }

  async sendApprovals(
    scope: TransactionScope,
    network: NetworkDescriptor,
    approvals: readonly ApprovalPlan[],
    owner: string,
    mode: ResolvedTransactionMode,
    feeLimit: Sun | undefined,
  ): Promise<string[]> {
    const txIds: string[] = [];
    // Always await approvals; explicit forwarding preserves scope getters and prototype methods.
    const approvalScope: TransactionScope =
      mode.mode === "broadcast"
        ? {
            get activeAccount() {
              return scope.activeAccount;
            },
            deadline: scope.deadline,
            wait: true,
            resolveAddress: (family) => scope.resolveAddress(family),
            emit: (event) => scope.emit(event),
            warn: (message) => scope.warn(message),
          }
        : scope;
    let awaiting: string | undefined;
    try {
      for (const approval of approvals) {
        awaiting = undefined;
        const outcome = await this.run(
          approvalScope,
          network,
          this.approvalPayload(network, approval),
          {
            mode,
            estimable: true,
            feeLimit,
            confirmationRequired: true,
            onSubmitted: (txId) => (awaiting = txId),
          },
        );
        awaiting = undefined;
        const txId = outcomeTxId(outcome);
        if (txId) txIds.push(txId);
        if (outcome.stage === "failed") {
          const result = typeof outcome.result === "string" ? ` (${outcome.result})` : "";
          throw new ChainError(
            "execution_reverted",
            `the approval for ${approval.symbol} failed on chain${result}; the main transaction was not sent`,
          );
        }
        // Only the deadline leaves an approval submitted; dependent calls require confirmation.
        if (mode.mode === "broadcast" && outcome.stage !== "confirmed") {
          throw new ChainError(
            "timeout",
            `the approval for ${approval.symbol} was not confirmed before the command's time limit; the main transaction was not sent; the approval may still confirm on chain`,
          );
        }
        await this.#assertAllowanceLanded(scope.deadline, network, approval, owner);
      }
    } catch (error) {
      // A wait that stopped on an error leaves its approval submitted, as a deadline does.
      if (awaiting) txIds.push(awaiting);
      throw approvalProgressError(error, txIds);
    }
    return txIds;
  }

  async run(
    scope: TransactionScope,
    network: NetworkDescriptor,
    payload: ContractCallPayload,
    options: TronCallOptions,
  ): Promise<TxOutcome> {
    return this.calls.run(scope, network, payload, options);
  }

  async planApprovals(
    deadline: ExecutionDeadline,
    network: NetworkDescriptor,
    owner: string,
    spender: string,
    sides: readonly SideAmount[],
  ): Promise<ApprovalPlan[]> {
    const approvals: ApprovalPlan[] = [];
    for (const side of sides) {
      const current = await this.liquidity.allowance(
        network,
        side.facts.address,
        owner,
        spender,
        requestDispatchCheck(deadline),
      );
      if (BigInt(current) >= BigInt(side.amount)) continue;
      const amount = side.approvalAmount ?? baseUnitAmount(side.amount);
      approvals.push({
        token: side.facts.address,
        symbol: side.facts.symbol,
        decimals: side.facts.decimals,
        spender,
        amount,
        isUnlimited: isUnlimitedAllowance(amount),
        currentAllowance: current,
      });
    }
    return approvals;
  }

  approvalPayload(network: NetworkDescriptor, approval: ApprovalPlan): ContractCallPayload {
    return this.liquidity.approvalPayload(
      network,
      approval.token,
      approval.spender,
      approval.amount,
    );
  }

  // A successful approval receipt does not guarantee the requested allowance was granted.
  async #assertAllowanceLanded(
    deadline: ExecutionDeadline,
    network: NetworkDescriptor,
    approval: ApprovalPlan,
    owner: string,
  ): Promise<void> {
    const now = await this.liquidity.allowance(
      network,
      approval.token,
      owner,
      approval.spender,
      requestDispatchCheck(deadline),
    );
    if (BigInt(now) < BigInt(approval.amount)) {
      throw new ChainError(
        "execution_reverted",
        `the approval for ${approval.symbol} confirmed but left an allowance of ${now}, below the ${approval.amount} this call needs`,
      );
    }
  }
}

// A zero floor lets that side settle at any amount.
export function withZeroMinimumFlag<S extends { readonly amountMinimum: string }>(
  side: S,
): S & { readonly acceptsAnyAmount?: true } {
  return side.amountMinimum === "0" ? { ...side, acceptsAnyAmount: true } : side;
}

export function withPositionManager<T extends { readonly router: string }>(
  view: T,
): Omit<T, "router"> & { positionManager: string } {
  const { router, ...rest } = view;
  return { ...rest, positionManager: router };
}

export function outcomeTxId(outcome: TxOutcome): string | undefined {
  return "txId" in outcome && typeof outcome.txId === "string" ? outcome.txId : undefined;
}

export function outcomeFee(outcome: TxOutcome): FeeReport {
  return outcome.stage === "plan" || outcome.stage === "built"
    ? outcome.fee
    : FEE_NOT_YET_ESTIMABLE;
}

function builtTx(outcome: TxOutcome): Record<string, unknown> {
  return outcome.stage === "built" ? { tx: outcome.tx, hex: outcome.hex } : {};
}

// Sum energy only; price and reserve apply to the account and must not be summed.
export function sumEnergyFees(fees: readonly FeeReport[]): FeeReport {
  if (fees.length === 0) return FEE_NOT_YET_ESTIMABLE;
  let energy = 0;
  for (const fee of fees) {
    if (fee.feeModel !== "tron-resource" || typeof fee.energy !== "number") {
      return FEE_NOT_YET_ESTIMABLE;
    }
    energy += fee.energy;
  }
  const first = fees[0] as TronFeeReport;
  return {
    feeModel: "tron-resource",
    energy,
    ...(first.energyPriceSun === undefined ? {} : { energyPriceSun: first.energyPriceSun }),
    ...(first.availableEnergy === undefined ? {} : { availableEnergy: first.availableEnergy }),
  };
}

function approvalProgressError(error: unknown, approvalTxIds: readonly string[]): unknown {
  if (approvalTxIds.length === 0) return error;
  const classified = classifyError(error);
  const ErrorType = classified.kind === "usage" ? UsageError : ExecutionError;
  return new ErrorType(
    classified.code,
    errorMessage`${classified.userMessage}; approval transactions already submitted: ${approvalTxIds.join(", ")}`,
    {
      ...classified.details,
      approvalTxIds: [...approvalTxIds],
    },
  );
}
