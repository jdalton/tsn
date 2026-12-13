import { bVal } from "./cyc_b.ts";
(globalThis as any).__evlog.push("cyc_a");
export const aVal = "A";
export function fromB(): string { return bVal; }
