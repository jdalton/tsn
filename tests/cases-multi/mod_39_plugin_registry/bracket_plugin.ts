// Bracket plugin file: default-exports a plugin object that wraps the input in square brackets and computes the new length.
import type { Plugin, PluginContext } from "./plugin.ts";

const bracketPlugin: Plugin = {
  name: "bracket",
  version: "0.9.3",
  apply(ctx: PluginContext): string {
    const before = ctx.input.length;
    ctx.input = "[" + ctx.input + "]";
    const after = ctx.input.length;
    return "加括号，长度 " + before + " -> " + after;
  },
};

export default bracketPlugin;
