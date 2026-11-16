import type { UserMessage } from "@tron-walletcli/plugin-sdk/domain";

// Spells this plugin's follow-up steps as text. The CLI spells registered steps only in the output it
// renders, so a message flattened earlier (for example into a Zod issue) would show the raw step name.
export function spellFollowUps(
  message: UserMessage,
  steps: Readonly<Record<string, (subject?: string) => string>>,
): UserMessage {
  if (message.parts === undefined) return message;
  const parts = message.parts.map((part) =>
    typeof part === "object" && "followUp" in part && Object.hasOwn(steps, part.followUp)
      ? steps[part.followUp]!(part.subject)
      : part,
  );
  return { ...message, parts };
}
