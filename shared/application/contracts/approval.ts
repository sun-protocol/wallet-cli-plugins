import type { ContractCallPayload, DispatchCheck } from "@tron-walletcli/plugin-sdk/application";
import type { BaseUnits, NetworkDescriptor } from "@tron-walletcli/plugin-sdk/domain";

export type ApprovalDomain = "sunpump-launchpad" | "sunswap-contracts";

export interface ApprovalCapablePort {
  // Brand prevents wiring an approval sequence to another protocol's contracts.
  readonly approvalDomain: ApprovalDomain;

  // Allowance in token base units.
  allowance(
    network: NetworkDescriptor,
    token: string,
    owner: string,
    spender: string,
    check: DispatchCheck,
  ): Promise<BaseUnits>;

  approvalPayload(
    network: NetworkDescriptor,
    token: string,
    spender: string,
    amount: BaseUnits,
  ): ContractCallPayload;
}
