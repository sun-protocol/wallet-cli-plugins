// The wallet-cli build under test, and fresh homes with both plugins installed.
import { cpSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { inject } from "vitest";

export const WALLET_CLI = resolve(process.env.WALLET_CLI ?? "../../wallet-cli/ts/dist/index.js");

export const ENTRY_ARGS = [WALLET_CLI];

export function newHome(prefix: string): string {
  const home = mkdtempSync(join(tmpdir(), prefix));
  cpSync(inject("templateHome"), home, { recursive: true });
  return home;
}
