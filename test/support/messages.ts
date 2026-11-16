import { cliMessage } from "@tron-walletcli/plugin-sdk/cli";
import type { UserMessage } from "@tron-walletcli/plugin-sdk/domain";
import { spellFollowUps } from "../../shared/adapters/inbound/messages.js";
import { SUNSWAP_FOLLOW_UPS } from "../../packages/sunswap/adapters/inbound/follow-ups.js";
import { SUNPUMP_FOLLOW_UPS } from "../../packages/sunpump/adapters/inbound/follow-ups.js";

// The message as the CLI renders it once both plugins registered their follow-up steps.
export function rendered(message: UserMessage): { message: string; textMessage: string } {
  return cliMessage(spellFollowUps(message, { ...SUNSWAP_FOLLOW_UPS, ...SUNPUMP_FOLLOW_UPS }));
}
