export {};
// module namespace objects as values: one per module, null prototype, sorted keys, live bindings, for-in / in /
// spread, util.inspect; ES modules from packages, CommonJS (default + detected names), the user's TypeScript modules,
// `export * as ns`
import * as A from "esm-ns";
import * as L from "./lib.ts";
import * as C from "cjs-ns";
import { sub } from "esm-ns";

console.log(A);
console.log(L);
console.log(C);
console.log(sub);
const ks: string[] = [];
for (const k in A) ks.push(k);
console.log(ks.join(","), typeof A, "counter" in A, "nope" in A, "default" in C);
const any: any = A;
console.log(any.counter, A.counter);
A.bump();
A.bump();
console.log(any.counter, A.counter, any.nope);
console.log({ ...C });
function pick(ns: any, k: string) {
  return ns[k];
}
console.log(pick(A, "name"), pick(L, "t"), pick(C, "b"), pick(A, "sub") === sub, pick(A, "sub") === pick(A, "sub"));
const again: any = A;
console.log(again === any);
