import { describe, expect, it } from "vitest";
import { cliMessage } from "@tron-walletcli/plugin-sdk/cli";
import { errorMessage, followUp, inputRef } from "@tron-walletcli/plugin-sdk/domain";
import { spellFollowUps } from "./messages.js";

const STEPS = { "demo-list": (subject?: string) => `demo list ${subject ?? "<name>"}` };

describe("spellFollowUps", () => {
  it("spells the given steps and leaves inputs and other steps to the CLI", () => {
    const message = errorMessage`set ${inputRef("tickSpacing")}; see '${followUp("demo-list", "x")}' or '${followUp("other-step")}'`;
    expect(cliMessage(spellFollowUps(message, STEPS)).message).toBe(
      "set --tick-spacing; see 'demo list x' or 'other-step'",
    );
  });

  it("returns a message without parts as it is", () => {
    const message = { message: "plain", textMessage: "plain" };
    expect(spellFollowUps(message, STEPS)).toBe(message);
  });
});
