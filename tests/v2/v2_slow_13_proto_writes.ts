// Writes the solve must still see (with v2_slow_12): a method of Array.prototype replaced in plain sight, and number-named
// properties of Object.prototype read through an object's number key.
"use strict";
export {};
const orig = Array.prototype.map;
(Array.prototype as any).map = function (this: any[], f: any) { return "patched:" + orig.call(this, f).join("|"); };
console.log([1, 2, 3].map((x: number) => x + 1));
(Object.prototype as any)[7] = "op7";
function D(this: any) { this[0] = "own0"; }
const d = new (D as any)();
const o: any = { a: 1 };
for (let i = 0; i < 9; i += 7) console.log(i, d[i], o[i]);
