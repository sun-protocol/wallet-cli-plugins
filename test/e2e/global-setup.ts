// Packs the built plugins, serves them from a loopback npm registry, and installs them by package name
// once into a template home, which each test copies into its own home.
import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import type { TestProject } from "vitest/node";
import { WALLET_CLI } from "./cli.js";
import { startRegistryStub } from "./registry-stub.js";

declare module "vitest" {
  export interface ProvidedContext {
    templateHome: string;
  }
}

const run = promisify(execFile);

export default async function setup(project: TestProject): Promise<() => Promise<void>> {
  const home = mkdtempSync(join(tmpdir(), "wcli-sun-template-"));
  const packs = mkdtempSync(join(tmpdir(), "wcli-sun-packs-"));
  const packages = new Map<string, { version: string; tarball: Buffer }>();
  for (const name of ["sunswap", "sunpump"]) {
    const dir = `packages/${name}`;
    const { name: pkg, version } = JSON.parse(readFileSync(`${dir}/package.json`, "utf8"));
    const { stdout } = await run("npm", [
      "pack",
      `./${dir}`,
      "--pack-destination",
      packs,
      "--ignore-scripts",
      "--json",
    ]);
    const [{ filename }] = JSON.parse(stdout);
    packages.set(pkg, { version, tarball: readFileSync(join(packs, filename)) });
  }
  const registry = await startRegistryStub(packages);
  // The stub answers only while this process is not blocked, so the CLI runs asynchronously.
  const cli = (args: string[]) =>
    run(process.execPath, [WALLET_CLI, ...args], {
      env: { ...process.env, WALLET_CLI_HOME: home },
    });
  await cli(["config", "pluginRegistry", registry.url]);
  for (const pkg of packages.keys()) await cli(["plugin", "install", pkg]);
  project.provide("templateHome", home);
  return async () => {
    await registry.close();
    rmSync(home, { recursive: true, force: true });
    rmSync(packs, { recursive: true, force: true });
  };
}
