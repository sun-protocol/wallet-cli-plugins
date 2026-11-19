import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import type { z } from "@tron-walletcli/plugin-sdk/cli";
import { sunpumpLaunchCommand, sunpumpLaunchTronHandler } from "./launch.js";
import {
  addPluginCommand,
  chainInputSchema,
  CommandRegistry,
} from "@tron-walletcli/plugin-sdk/testing";
import type { SunPumpTokenLaunchService } from "../../../application/use-cases/token-launch-service.js";
import type { NetworkDescriptor } from "@tron-walletcli/plugin-sdk/domain";
import type { PluginCommandContext } from "@tron-walletcli/plugin-sdk/cli";

interface SafeParse {
  success: boolean;
  data?: Record<string, unknown>;
  error?: { issues: (z.core.$ZodIssue & { params?: { errorCode?: string } })[] };
}

const registry = new CommandRegistry();
addPluginCommand(registry, {
  ...sunpumpLaunchCommand,
  families: { tron: sunpumpLaunchTronHandler({} as SunPumpTokenLaunchService) },
});
const launch = registry.resolveChain(["sunpump", "launch"])!;
const schema = chainInputSchema(launch.spec, launch.families.tron!).input as unknown as {
  safeParse: (value: unknown) => SafeParse;
};

function refusals(value: Record<string, unknown>): { path: string; code?: string }[] {
  return (schema.safeParse(value).error?.issues ?? []).map((issue) => ({
    path: String(issue.path[0]),
    code: issue.params?.errorCode,
  }));
}

const BASE = { name: "Test Token", symbol: "TST", description: "demo" };

describe("the required options", () => {
  it("takes the three the service requires, and defaults --dry-run to off", () => {
    const parsed = schema.safeParse(BASE);
    expect(parsed.success).toBe(true);
    expect(parsed.data).toMatchObject({ ...BASE, dryRun: false });
  });

  it.each(["name", "symbol", "description"])("requires --%s", (field) => {
    const value = { ...BASE } as Record<string, unknown>;
    delete value[field];
    expect(refusals(value)).toEqual([{ path: field, code: undefined }]);
  });

  it("leaves the name and symbol rules to the service", () => {
    expect(
      schema.safeParse({ ...BASE, name: "a".repeat(300), symbol: "lower case $$" }).success,
    ).toBe(true);
  });
});

describe("the optional options", () => {
  it.each(["twitterUrl", "telegramUrl", "websiteUrl"])(
    "refuses a %s that is not http(s)",
    (field) => {
      expect(refusals({ ...BASE, [field]: "example.com" })).toEqual([
        { path: field, code: undefined },
      ]);
      expect(refusals({ ...BASE, [field]: "ftp://example.com" })).toEqual([
        { path: field, code: undefined },
      ]);
      expect(schema.safeParse({ ...BASE, [field]: "http://example.com" }).success).toBe(true);
      expect(schema.safeParse({ ...BASE, [field]: "https://example.com" }).success).toBe(true);
    },
  );

  it("refuses --image and --image-base64 together as invalid_option", () => {
    expect(refusals({ ...BASE, image: "./logo.png", imageBase64: "QQ==" })).toEqual([
      { path: "image", code: "invalid_option" },
    ]);
    expect(schema.safeParse({ ...BASE, image: "./logo.png" }).success).toBe(true);
    expect(schema.safeParse({ ...BASE, imageBase64: "QQ==" }).success).toBe(true);
  });

  it("treats a missing logo as valid — the token is created without one", () => {
    expect(schema.safeParse(BASE).success).toBe(true);
  });
});

describe("what the command declares", () => {
  it("needs no account, no password and no broadcast", () => {
    expect(sunpumpLaunchCommand.wallet).toBe("none");
    expect(sunpumpLaunchCommand.auth).toBe("none");
    expect(sunpumpLaunchCommand.broadcasts).toBeUndefined();
  });

  it("refuses --account, and says why", () => {
    expect(sunpumpLaunchCommand.rejectsAccount).toMatch(/created by SunPump/);
  });

  it("is gated on its own capability, so a network that may be listed is not one that may mint", () => {
    expect(sunpumpLaunchCommand.capability).toBe("sunpump.launch");
  });

  it("has no --wait, --build-only or --quote flag to offer", () => {
    const flags = Object.keys(sunpumpLaunchCommand.fields.shape);
    expect(flags).not.toContain("buildOnly");
    expect(flags).not.toContain("wait");
    expect(flags).not.toContain("quote");
    expect(flags).not.toContain("feeLimit");
  });

  it("offers exactly the documented flags", () => {
    expect(Object.keys(sunpumpLaunchCommand.fields.shape).sort()).toEqual([
      "description",
      "dryRun",
      "image",
      "imageBase64",
      "name",
      "symbol",
      "telegramUrl",
      "twitterUrl",
      "websiteUrl",
    ]);
  });

  it("says in its help that the new token is not the local account's", () => {
    expect(sunpumpLaunchCommand.description).toMatch(/not tied to any local account/);
    expect(sunpumpLaunchCommand.description).toMatch(
      /chosen by SunPump and is NOT your active account/,
    );
  });
});

describe("reading the logo file", () => {
  const net = { id: "tron:728126428", family: "tron" } as NetworkDescriptor;
  const ctx = {} as PluginCommandContext;

  function handlerCapturing() {
    const calls: Record<string, unknown>[] = [];
    const service = {
      launch: async (_d: unknown, _n: NetworkDescriptor, input: Record<string, unknown>) => {
        calls.push(input);
        return { kind: "sunpump-launch", mode: "dry-run" };
      },
    } as unknown as SunPumpTokenLaunchService;
    return { calls, handler: sunpumpLaunchTronHandler(service) };
  }

  it("reads --image during a dry run, and reports a missing file as file_not_found", async () => {
    const { calls, handler } = handlerCapturing();
    await expect(
      handler.run(ctx, net, { ...BASE, image: "./no-such-logo.png", dryRun: true }),
    ).rejects.toMatchObject({ code: "file_not_found" });
    expect(calls).toEqual([]);
  });

  it("passes a base64 logo through untouched", async () => {
    const { calls, handler } = handlerCapturing();
    await handler.run(ctx, net, { ...BASE, imageBase64: "QUJDRA==", dryRun: true });
    expect(calls[0]).toMatchObject({ image: { source: "base64", base64: "QUJDRA==" } });
  });

  it("encodes the file's own bytes, and reports its size on disk", async () => {
    const { calls, handler } = handlerCapturing();
    const path = fileURLToPath(new URL("./__fixtures__/logo.txt", import.meta.url));
    await handler.run(ctx, net, { ...BASE, image: path, dryRun: true });
    expect(calls[0]).toMatchObject({
      image: { source: "file", path, bytes: 4, base64: Buffer.from("ABCD").toString("base64") },
    });
  });
});
