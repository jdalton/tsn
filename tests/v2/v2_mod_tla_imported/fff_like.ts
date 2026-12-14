// Exact fff.node.ts pattern: rejected dynamic import().catch(...) at top level of an imported module
import { order } from "./leaf.ts";
import { syncDerived } from "./sync_mid.ts";

order.push(`fff:start(${syncDerived})`);

// @ts-expect-error optional missing module tested for rejected dynamic import().catch()
const { FileFinder } = await import("./nonexistent_optional_addon.js").catch(() => ({
  FileFinder: undefined as undefined | { name: string },
}));

export const fffAvailable = FileFinder !== undefined;
export const fffFallback = FileFinder ?? "fallback-ok";

order.push(`fff:done(${fffAvailable})`);
