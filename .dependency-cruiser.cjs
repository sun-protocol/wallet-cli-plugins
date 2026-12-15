// Import rules for the two plugins. Run with `npm run depcruise`.
// A layer directory is packages/<name>/ or shared/; index.ts of a package is its composition root.
const UNIT = "^(packages/[^/]+|shared)/";
// Production modules; a test may import what it needs to test its subject.
const TESTS = "(\\.test\\.ts$|/__fixtures__/)";

module.exports = {
  forbidden: [
    {
      name: "sdk-adapters-only",
      severity: "error",
      comment:
        "a sun-sdk package is a vendor SDK and belongs behind the outbound adapter that owns it; anywhere else it puts a vendor's types in a port or a use case",
      from: { path: UNIT, pathNot: `${UNIT}adapters/outbound/` },
      // Unanchored: an installed package resolves under node_modules/, an unresolved one keeps its
      // bare specifier, and both must match. Type-only imports count too.
      to: { path: "@sun-protocol/sun-sdk-" },
    },
    {
      name: "no-runtime-import",
      severity: "error",
      comment:
        "@sun-protocol/sun-sdk-runtime can broadcast and build a wallet from a private key; only the read-only runtime wrapper imports it",
      from: {
        path: UNIT,
        pathNot: "^packages/sunswap/adapters/outbound/sunswap/sdk-runtime\\.ts$",
      },
      to: { path: "@sun-protocol/sun-sdk-runtime" },
    },
    {
      name: "domain-imports-nothing-outward",
      severity: "error",
      comment: "domain imports only domain (architecture rule 9.2)",
      from: { path: `${UNIT}domain/`, pathNot: TESTS },
      to: { path: `${UNIT}(application/|adapters/|index\\.ts$)` },
    },
    {
      name: "application-imports-domain-only",
      severity: "error",
      comment: "application imports only application and domain (architecture rule 9.2)",
      from: { path: `${UNIT}application/`, pathNot: TESTS },
      to: { path: `${UNIT}(adapters/|index\\.ts$)` },
    },
    {
      name: "inbound-not-outbound",
      severity: "error",
      comment: "inbound and outbound adapters do not import each other (architecture rule 9.2)",
      from: { path: `${UNIT}adapters/inbound/`, pathNot: TESTS },
      to: { path: `${UNIT}(adapters/outbound/|index\\.ts$)` },
    },
    {
      name: "outbound-not-inbound",
      severity: "error",
      comment: "inbound and outbound adapters do not import each other (architecture rule 9.2)",
      from: { path: `${UNIT}adapters/outbound/`, pathNot: TESTS },
      to: { path: `${UNIT}(adapters/inbound/|index\\.ts$)` },
    },
    {
      name: "no-cross-package",
      severity: "error",
      comment: "the plugins share code only through shared/, never through each other",
      from: { path: "^packages/([^/]+)/" },
      to: { path: "^packages/", pathNot: "^packages/$1/" },
    },
    {
      name: "no-circular",
      severity: "error",
      comment: "no circular dependencies",
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    exclude: { path: "^packages/[^/]+/dist/" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "types", "node", "default"],
      extensions: [".ts", ".mjs", ".js", ".d.ts"],
    },
  },
};
