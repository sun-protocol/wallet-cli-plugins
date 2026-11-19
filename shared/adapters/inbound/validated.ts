import type { PluginFamilyHandler } from "@tron-walletcli/plugin-sdk/cli";
import { assertSunConfigValid } from "../../domain/network.js";

// An invalid sunswap or sunpump network block fails the command with invalid_value before it runs.
export function validated(handler: PluginFamilyHandler): PluginFamilyHandler {
  return {
    ...handler,
    run: (ctx, net, input) => {
      assertSunConfigValid(net);
      return handler.run(ctx, net, input);
    },
  };
}
