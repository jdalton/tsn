// in a cycle with b.ts: b runs first and reads a's bindings before they are initialized
import * as b from "./b.ts";
export const one = 1;
export let seen = typeof b.early;
export function fn() { return one; }
export class K {}
