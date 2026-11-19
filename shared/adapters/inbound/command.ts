import type { FamilyCommand } from "@tron-walletcli/plugin-sdk/cli";

// A SUN command without its TRON handler, which needs the plugin's services.
export type SunCommand = Omit<FamilyCommand, "families">;
