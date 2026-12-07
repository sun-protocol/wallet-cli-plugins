import { describe, expect, it } from "vitest";
import type { NetworkDescriptor } from "@tron-walletcli/plugin-sdk/domain";
import { predicate } from "./capabilities.js";

const NET = { id: "tron:728126428", family: "tron" } as NetworkDescriptor;

describe("predicate", () => {
  it("maps the answer to supported or unsupported", () => {
    expect(predicate(() => true)(NET)).toBe("supported");
    expect(predicate(() => false)(NET)).toBe("unsupported");
  });

  it("reads a network whose block cannot be read as supported, so the command reports it", () => {
    const failing = predicate(() => {
      throw new Error("invalid block");
    });
    expect(failing(NET)).toBe("supported");
  });
});
