// WS4: the callback-free Array.prototype methods (indexOf, lastIndexOf, includes, slice, concat, join, reverse, fill, at, flat)
// on number, string, boolean and object arrays, with the spec's edge cases (negative / fractional / NaN / infinite indices, NaN
// elements, empty arrays). The same output with and without TSN_TS_BUILTINS=1 (lib/js/array.ts).
const ns: number[] = [3, 1, NaN, 4, 1, 5, -0, 9];
const ss: string[] = ["b", "a", "c", "a", ""];
const bs: boolean[] = [true, false, true];
type P = { x: number };
const p1: P = { x: 1 };
const p2: P = { x: 2 };
const os: P[] = [p1, p2, p1];
const none: number[] = [];

console.log(ns.indexOf(1), ns.indexOf(1, 2), ns.indexOf(1, -4), ns.indexOf(1, -100), ns.indexOf(1, 100), ns.indexOf(NaN), ns.indexOf(0), ns.indexOf(1, 1.7), ns.indexOf(3, NaN), ns.indexOf(1, Infinity), ns.indexOf(1, -Infinity));
console.log(ss.indexOf("a"), ss.indexOf("a", 2), ss.indexOf(""), ss.indexOf("z"), none.indexOf(1), bs.indexOf(false), os.indexOf(p1, 1), os.indexOf({ x: 1 }));
console.log(ns.lastIndexOf(1), ns.lastIndexOf(1, 3), ns.lastIndexOf(1, -5), ns.lastIndexOf(1, -100), ns.lastIndexOf(1, 100), ns.lastIndexOf(NaN), ns.lastIndexOf(3, -Infinity), ns.lastIndexOf(9, Infinity));
console.log(ss.lastIndexOf("a"), ss.lastIndexOf("a", 2), ss.lastIndexOf("b", 0), none.lastIndexOf(1), os.lastIndexOf(p1), os.lastIndexOf(p2, 0));
console.log(ns.includes(NaN), ns.includes(0), ns.includes(-0), ns.includes(1, 5), ns.includes(9, -1), ns.includes(3, -100), ns.includes(3, 100), none.includes(0));
console.log(ss.includes("c"), ss.includes("C"), ss.includes(""), bs.includes(false), os.includes(p2), os.includes({ x: 2 }));

console.log(ns.slice().join(","), ns.slice(2).join(","), ns.slice(-3).join(","), ns.slice(1, -1).join(","), ns.slice(5, 2).length, ns.slice(1.9, 3.1).join(","), ns.slice(NaN, 2).join(","), ns.slice(-Infinity, Infinity).length, ns.slice(100).length);
console.log(ss.slice(1, 3).join("|"), none.slice().length, os.slice(1)[0] === p2);
const sl = ns.slice();
sl[0] = 100;
console.log(ns[0], sl[0]);

console.log(ns.concat([7, 8]).join(","), ss.concat([]).join("|"), none.concat(none).length, none.concat([1]).join(","));
const cc = ss.concat(ss);
cc[0] = "z";
console.log(cc.length, cc[0], ss[0], cc[5]);

console.log(ns.join(), ns.join(""), ns.join(" - "), ss.join(), none.join(), bs.join("/"), [1.5, -2e21, 1e-7].join(";"));
const holes: (number | undefined | null)[] = [1, undefined, null, 2];
console.log(holes.join("-"), holes.join());

const r1 = [1, 2, 3, 4];
const r2 = r1.reverse();
console.log(r1.join(","), r2 === r1);
const r3 = ["a", "b", "c"];
r3.reverse();
console.log(r3.join(""), none.reverse().length, [1].reverse().join(","));

const f1 = [1, 2, 3, 4, 5];
console.log(f1.fill(0, 1, 3).join(","), f1.fill(9, -2).join(","), f1.fill(7, NaN, 1).join(","), f1.fill(8, 3, 1).join(","), f1.fill(6).join(","));
const f2 = ["x", "y", "z"];
console.log(f2.fill("q", 1).join(""), f2.fill("w", -Infinity, Infinity).join(""));

console.log(ns.at(0), ns.at(-1), ns.at(1.5), ns.at(-1.5), ns.at(100), ns.at(-100), ns.at(NaN), none.at(0), ss.at(-2), os.at(1) === p2);

const nested: number[][] = [[1, 2], [], [3], [4, 5, 6]];
console.log(nested.flat().join(","), nested.flat().length, ([] as string[][]).flat().length, [["a"], ["b", "c"]].flat().join(""));
