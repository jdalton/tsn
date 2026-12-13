import { early } from "./d.ts";
export var v = 5;
var n = 10;
export function peek(): string { return "v=" + String(v) + " n=" + String(n); }
export function bump(): number { return ++n; }
export const later = (): string => early + "/" + peek();
