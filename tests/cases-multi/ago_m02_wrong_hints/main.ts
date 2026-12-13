import { scale, area, Acc, label, twice, sum, fib, addAll, joinParts } from "./lib.ts";

// values the hints expect, and values they do not (the guarded path must give Node's results for both)
const xs: unknown[] = [3, -0, 2.5, NaN, "7", "x", undefined, null, true, {}, [4], 1e300];
for (const x of xs) console.log("scale", String(x), scale(x, 3), Object.is(scale(x, -1), -0));
const bags: Record<string, unknown>[] = [{ w: 2, h: 3 }, { w: 2 }, { w: "2", h: 3 }, { h: 4 }, { w: 1.5, h: -0 }, { w: 2, h: undefined }];
for (const b of bags) console.log("area", String(b.w), String(b.h), area(b));
const acc = new Acc();
for (const v of [1, "abc", 2.5, "", -3]) console.log("add", acc.add(v));
for (const v of ["a", 1, null, "Zz", undefined]) console.log("label", label(v));
for (const v of ["ab", 3, -0]) console.log("twice", twice(v));
console.log("sum", sum([1, 2, 3.5]));
console.log("fib", fib(20), fib("x"), fib(1.5));
const as_: unknown[] = [1, "3", 1.5, undefined, -0, true];
const bs: unknown[] = [2, 4, "x", null, -0, 2];
for (let i = 0; i < as_.length; i++) console.log("addAll", addAll(as_[i], bs[i]), Object.is(addAll(as_[i], bs[i]), -0));
const objs: Record<string, unknown>[] = [{ x: "a", y: "b" }, { x: 1, y: 2, sep: "+" }, { x: "a", y: "b", sep: "/" }, {}, { x: null, y: true }];
for (const o of objs) console.log("joinParts", joinParts(o));
