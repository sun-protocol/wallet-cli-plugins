import { describe, expect, it, vi } from "vitest";
import { z, type ChainCommand, type CommandContext } from "@tron-walletcli/plugin-sdk/cli";
import type { JsonValue, NetworkDescriptor } from "@tron-walletcli/plugin-sdk/domain";
import { validated } from "./validated.js";

function net(extensions: Record<string, JsonValue>): NetworkDescriptor {
  return {
    id: "tron:728126428",
    family: "tron",
    chainId: "728126428",
    nativeSymbol: "TRX",
    capabilities: [],
    extensions,
  } as NetworkDescriptor;
}

function wrapped() {
  const run = vi.fn(async () => ({ ran: true }));
  const command: ChainCommand = {
    path: ["sunswap", "price"],
    families: ["tron"],
    wallet: "none",
    auth: "none",
    fields: z.object({}),
    examples: [],
    run,
  };
  return { run, command: validated(command) };
}

describe("validated", () => {
  it("refuses an invalid SunPump block before the command runs, also on a SunSwap command", async () => {
    const { run, command } = wrapped();
    const invalid = net({ sunpump: { apiBaseUrl: "not a url" } });
    // The wrapper throws synchronously; the core awaits the call inside its own async run.
    await expect(
      Promise.resolve().then(() => command.run({} as CommandContext, invalid, {})),
    ).rejects.toMatchObject({ code: "invalid_value", message: expect.stringContaining("sunpump") });
    expect(run).not.toHaveBeenCalled();
  });

  it("runs the command with its arguments when both blocks are valid", async () => {
    const { run, command } = wrapped();
    const ctx = {} as CommandContext;
    const valid = net({});
    await expect(command.run(ctx, valid, { a: 1 })).resolves.toEqual({ ran: true });
    expect(run).toHaveBeenCalledWith(ctx, valid, { a: 1 });
  });
});
