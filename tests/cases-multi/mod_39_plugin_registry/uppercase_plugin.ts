// Uppercase plugin file: default-exports a plugin object that uppercases the whole input and counts letters.
import type { Plugin, PluginContext } from "./plugin.ts";

const uppercasePlugin: Plugin = {
  name: "uppercase",
  version: "1.2.0",
  apply(ctx: PluginContext): string {
    let letters = 0;
    for (const ch of ctx.input) {
      if (ch !== " ") letters += 1;
    }
    ctx.input = ctx.input.toUpperCase();
    return "转大写，处理 " + letters + " 个非空格字符";
  },
};

export default uppercasePlugin;
