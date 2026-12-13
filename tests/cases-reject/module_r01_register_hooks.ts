// expect-error: node:module registerHooks() (module loader hooks) is not supported
// tsn-types: node
// pi's experimental/source-resolver.ts (a `node --import` preload): registerHooks changes how later imports are resolved.
// A compiled program resolves every import at compile time and has no loader to hook, so this is an explicit stop, never a silent no-op.
import { registerHooks } from "node:module";
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "virtual:x") return { url: "file:///tmp/x.mjs", shortCircuit: true };
    return nextResolve(specifier, context);
  },
});
console.log("registered");
