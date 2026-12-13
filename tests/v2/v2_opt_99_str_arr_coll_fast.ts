"use strict";
// Regression test for string/array/collection fast paths, bool jump-threading, bitmask switch, charCodeAt loops, and eqnum.

// 1. Short S1 ===, slice (subcache + intern lookup + TSN2_SLICE), fromCodePoint, toLowerCase/toUpperCase
const big = "<div class='row' id='r1' data-long-attr='0123456789abcdefXYZ'>Hello &amp; café ß</div>";
const sDiv = big.slice(1, 4);
const sDiv2 = big.slice(1, 4);
const sClass = big.slice(5, 10);
const sLong = big.slice(41, 60); // >= 16 -> TSN2_SLICE
const sEmpty = big.slice(5, 5);
const sEmpty2 = big.slice(6, 5);
const sOne = big.slice(0, 1);
const sTail = big.slice(big.length - 6);
const sUndef = big.slice(1, undefined as any);
const sNeg = big.slice(-6, -1);
const sFrac = big.slice(1.9, 4.1);
const sNan = big.slice(NaN, 4);
console.log(
  "slice_eq",
  sDiv === "div",
  sDiv === sDiv2,
  sClass === "class",
  sClass === "clast",
  sLong === "0123456789abcdefXYZ",
  sLong.charCodeAt(0),
  sLong.charCodeAt(18),
  sEmpty === "",
  sEmpty2 === "",
  sOne === "<",
  sTail === "</div>",
  sUndef.startsWith("div "),
  sNeg === "/div>",
  sFrac === "div",
  sNan === "<div",
);

// Non-ASCII S1 vs S2 strict equality
const eq = (a: string, b: string) => a === b;
const s1a: string = "café";
const s1b: string = "caf" + String.fromCodePoint(0xe9);
const s2a: string = "a\u2603b";
const s2b: string = "a" + String.fromCodePoint(0x2603) + "b";
console.log("eq_unicode", eq(s1a, s1b), eq(s2a, s2b), eq(s1a, s2a), eq("a", "b"), eq("0123456789abcdef", "0123456789abcdeg"));

// String.fromCodePoint fast path + edge cases
let fcpErr = "";
try {
  String.fromCodePoint(-1);
} catch (e: any) {
  fcpErr = e.name;
}
let fcpErr2 = "";
try {
  String.fromCodePoint(1.5);
} catch (e: any) {
  fcpErr2 = e.name;
}
let fcpErr3 = "";
try {
  String.fromCodePoint(0x110000);
} catch (e: any) {
  fcpErr3 = e.name;
}
console.log(
  "fcp",
  String.fromCodePoint(65),
  String.fromCodePoint(0x2603),
  String.fromCodePoint(0x1f600).length,
  String.fromCodePoint(0x1f600).codePointAt(0),
  String.fromCodePoint(),
  String.fromCodePoint(65, 66, 67),
  fcpErr,
  fcpErr2,
  fcpErr3,
);

// toLowerCase / toUpperCase short ASCII unchanged, changed, Latin-1, non-ASCII
console.log(
  "case",
  "div".toLowerCase(),
  "DIV".toLowerCase(),
  "a".toLowerCase(),
  "A".toLowerCase(),
  "id".toLowerCase(),
  "ID".toLowerCase(),
  "href".toLowerCase(),
  "HREF".toLowerCase(),
  "abcdefgh".toLowerCase(),
  "AbCdEfGh".toLowerCase(),
  "div".toUpperCase(),
  "DIV".toUpperCase(),
  "ß".toUpperCase(),
  "É".toLowerCase(),
  "".toLowerCase(),
);

// 2. Object.hasOwn & dynamic o[k] = v (plain, empty, dict, sealed, frozen)
const emptyObj: any = {};
console.log("hasown_empty", Object.hasOwn(emptyObj, sDiv), Object.hasOwn(emptyObj, "toString"));
emptyObj[sDiv] = "v1";
emptyObj[sClass] = "v2";
const dynKey = ("k_" + 12345).slice(0, 7);
emptyObj[dynKey] = "v3";
console.log("hasown_filled", Object.hasOwn(emptyObj, "div"), Object.hasOwn(emptyObj, sClass), Object.hasOwn(emptyObj, dynKey), emptyObj.div, emptyObj.class, emptyObj[dynKey]);

const sealedObj: any = Object.seal({ a: 1 });
sealedObj["a"] = 2;
let sealErr = "";
try {
  sealedObj["b"] = 3;
} catch (e: any) {
  sealErr = e.name;
}
console.log("sealed_set", sealedObj.a, sealErr);

// 3. Array push(1), pop(), indexOf, lastIndexOf (plain, holes, frozen, interned vs non-interned)
const st: string[] = [];
st.push("div");
st.push(sClass);
st.push("span");
st.push(sDiv);
console.log(
  "arr_idx",
  st.lastIndexOf("div"),
  st.lastIndexOf(sDiv),
  st.lastIndexOf("span"),
  st.lastIndexOf("missing"),
  st.lastIndexOf("div", 2),
  st.indexOf("class"),
  st.indexOf(sClass),
  st.indexOf("div", 1),
  st.pop(),
  st.length,
);

const numArr: any[] = [1, NaN, -0, 2];
console.log("arr_num_idx", numArr.indexOf(NaN), numArr.indexOf(0), numArr.lastIndexOf(-0), numArr.lastIndexOf(1));

const frozenArr: any = Object.freeze([10, 20]);
let fpErr = "";
try {
  frozenArr.push(30);
} catch (e: any) {
  fpErr = e.name;
}
let fpopErr = "";
try {
  frozenArr.pop();
} catch (e: any) {
  fpopErr = e.name;
}
console.log("arr_frozen", fpErr, fpopErr);

// 4. Map.get / Set.has (inline 1-probe string fast path + tombstones + non-interned slices)
const set = new Set<string>(["br", "img", "hr", "input", "meta", "link"]);
const map = new Map<string, number>([
  ["p", 1],
  ["li", 2],
  ["td", 3],
  ["tr", 4],
]);
map.delete("td");
const freshP = ("xxp").slice(2, 3);
const freshLi = ("xxliyy").slice(2, 4);
const freshTd = ("xxtdyy").slice(2, 4);
const freshBr = ("xxbryy").slice(2, 4);
console.log(
  "coll_fast",
  set.has("br"),
  set.has(freshBr),
  set.has(sDiv),
  set.has("nonexistent_key_xyz"),
  map.get(freshP),
  map.get(freshLi),
  map.get(freshTd),
  map.get("div"),
);

// 5. Bool jump-threading + 64-bit bitmask switch + unboxed charCodeAt loop
function isEndOfTag(c: number): boolean {
  return c === 47 || c === 62 || c === 32 || c === 10 || c === 9 || c === 12 || c === 13;
}
function scanCount(str: string): number {
  let hits = 0;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    if (isEndOfTag(c)) hits++;
  }
  return hits;
}
console.log(
  "bitmask_scan",
  scanCount(big),
  scanCount(sLong),
  isEndOfTag(47),
  isEndOfTag(62),
  isEndOfTag(64),
  isEndOfTag(-1),
  isEndOfTag(32.5),
  isEndOfTag(NaN),
  isEndOfTag(-0),
);

// 6. Constant eqnum (+0, -0, NaN, non-zero constants, non-numbers)
function checkEqNum(v: any): string {
  return [v === 0, v === 1, v === -1, v === 2].map((b) => (b ? "1" : "0")).join("");
}
console.log(
  "eqnum",
  checkEqNum(0),
  checkEqNum(-0),
  checkEqNum(1),
  checkEqNum(-1),
  checkEqNum(2),
  checkEqNum(NaN),
  checkEqNum("1"),
  checkEqNum(true),
  checkEqNum(null),
  checkEqNum(undefined),
);
