// Synchronous module depending on async mid.ts (must run only after mid.ts settles)
import { midValue } from "./mid.ts";
import { order } from "./leaf.ts";

order.push(`sync_mid(${midValue})`);

export const syncDerived = `derived:${midValue}`;
