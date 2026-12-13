import { aVal } from "./cyc_a.ts";
(globalThis as any).__evlog.push("cyc_b");
export const bVal = "B";
export function fromA(): string { return aVal; }
