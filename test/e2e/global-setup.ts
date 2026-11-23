// Installs the built plugins once into a template home, which each test copies into its own home.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { TestProject } from "vitest/node";
import { WALLET_CLI } from "./cli.js";

declare module "vitest" {
  export interface ProvidedContext {
    templateHome: string;
  }
}

export default function setup(project: TestProject): () => void {
  const home = mkdtempSync(join(tmpdir(), "wcli-sun-template-"));
  for (const name of ["sunswap", "sunpump"]) {
    execFileSync(process.execPath, [WALLET_CLI, "plugin", "install", `./packages/${name}`], {
      env: { ...process.env, WALLET_CLI_HOME: home },
      stdio: "pipe",
    });
  }
  project.provide("templateHome", home);
  return () => rmSync(home, { recursive: true, force: true });
}
