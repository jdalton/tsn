export {};
// typed string functions (OOp::StrFn), "length" sites, one-byte string builders
const base = "the quick brown fox ";
const wide = "naïve 日本語 text — fox ";
const rope = base + wide + base.repeat(3);
const idx: number[] = [0, 1, -1, 3, -3, 5.9, -5.9, 0.5, -0.5, 1e9, -1e9, 1e300, -1e300, Infinity, -Infinity, NaN, -0];
function show(s: string): string {
  let out = "";
  for (const a of idx) {
    out += "|" + s.slice(a) + "," + s.substring(a).length + "," + s.charAt(a);
    for (const b of idx) {
      out += ";" + s.slice(a, b).length + "." + s.substring(a, b).length;
      out += "." + s.indexOf("o", a) + s.indexOf("", b) + (s.includes("fox", b) ? "y" : "n") + (s.startsWith("q", a) ? "y" : "n") + (s.endsWith("e", a) ? "y" : "n");
    }
  }
  return out;
}
let h = 0;
for (const s of [base, wide, rope, "", "é", "日"]) {
  const t = show(s);
  for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0;
  console.log(t.length, h, t.slice(0, 60));
}
for (let i = -3; i < 6; i++) console.log(i, JSON.stringify([base.slice(i), base.slice(i, i + 4), wide.slice(-i, 9), base.substring(i, 4), wide.charAt(i + 7)]));
console.log(base.indexOf("x"), base.indexOf("qu", 4), base.indexOf("qu", 5), base.indexOf("日"), wide.indexOf("日"), wide.indexOf("—", 3), base.indexOf(""), base.indexOf("", 99));
console.log(base.slice(), base.substring(2), base.startsWith("the"), base.endsWith("x "), base.includes("brown", 10), base.includes("brown", 11));

// primitive search strings that are not strings
const odd: (string | number | null | undefined | boolean)[] = ["1", 1, null, undefined, true];
const hay = "a1 null undefined true";
for (let i = 0; i <= odd.length; i++) console.log(hay.indexOf(odd[i] as string), hay.includes(odd[i] as string), hay.startsWith(odd[i] as string, 1));
try {
  (hay as any).indexOf(Symbol("s"), 2);
} catch (e) {
  console.log((e as Error).name, (e as Error).message);
}

// "length" of anything
class L { length = 7; }
const things: any[] = ["abc", wide, base + rope, [1, 2, 3], new L(), { length: "x" }, (a: number, b: number) => a + b, new Uint8Array(5), 5, true, { get length() { return 42; } }, Object.create({ length: 9 })];
let acc = "";
for (let r = 0; r < 3; r++) for (const x of things) acc += x.length + " ";
console.log(acc);
for (const x of [undefined, null] as any[]) {
  try {
    console.log(x.length);
  } catch (e) {
    console.log((e as Error).message);
  }
}
const needles: string[] = ["fox", "日", "q"];
let sum = 0;
for (let i = 0; i < 3; i++) sum += needles[i].length;
console.log(sum);
try {
  for (let i = 0; i < 5; i++) sum += needles[i].length;
} catch (e) {
  console.log((e as Error).message, sum);
}

// builders: one-byte, widened at the first, a middle and the last unit; kept apart
for (const p of ["plain", "é latin", "日 first", "mid 日 dle", "last 日"]) {
  console.log(JSON.stringify({ [p]: [p, p.repeat(3)], k: { v: p + "\n\u0001" } }), [p, p + p].join("—"), [p, p].join("-"), p.toUpperCase(), p.replace("l", "日"), p.padEnd(12, "ab"), p.padStart(12, "日x"));
  console.log({ [p]: p, nested: { a: [p], b: new Map([[p, { p }]]) }, e: new Set([p]) });
  console.log(`${p}:${p.split("").reverse().join("")}`, encodeURIComponent(p), p.replaceAll("l", "é"));
}
console.log("ab".repeat(0) === "", "x".repeat(70).length, "日x".repeat(5), "abc".repeat(7));
const err = new RangeError("日 oops");
err.name = "日Error";
console.log(String(err), [1.5, "é", null].toString());
