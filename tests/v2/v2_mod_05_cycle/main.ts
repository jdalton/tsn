export {};
// Import cycles whose modules are static (design §10.2, deviation D1): what a program that does not fail in Node sees is
// unchanged. a <-> b: lexical bindings, read only after both ran. c <-> d: d runs first and reads c's `var` early
// (undefined in Node, and c's own function sees it too): c must not be static.
import { A, label, makeB, TABLE } from "./a.ts";
import { B, useA, names } from "./b.ts";
import { v, bump, later } from "./c.ts";
import { early, earlyCall } from "./d.ts";

const b = makeB();
console.log(label, b instanceof B, b.owner(), useA(), names.join(","));
console.log(TABLE.x, TABLE.y.z, new A().hi(), A.kind);
TABLE.x = 7;
console.log(TABLE.x, useA());
console.log(early, earlyCall, v, bump(), later());
