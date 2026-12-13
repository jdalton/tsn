export let n = 1;
export function inc(): number { n += 1; return n; }
export const obj = { k: "v" };
export class K { v: number; constructor(v: number) { this.v = v; } get twice() { return this.v * 2; } }
