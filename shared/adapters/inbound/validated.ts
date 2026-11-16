import type { PluginFamilyBinding } from "@tron-walletcli/plugin-sdk/cli";
import { assertSunConfigValid } from "../../domain/network.js";

// An invalid sunswap or sunpump network block fails the command with invalid_value before it runs.
export function validated(binding: PluginFamilyBinding): PluginFamilyBinding {
  return {
    ...binding,
    run: (ctx, net, input) => {
      assertSunConfigValid(net);
      return binding.run(ctx, net, input);
    },
  };
}
