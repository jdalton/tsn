export {};
// The runtime's generic paths on receivers and operands of every type: substrings kept as parts, arithmetic, comparisons,
// `.length`, charCodeAt, element reads, Math functions, properties beyond the inline slots.
const show = (f: () => unknown): string => {
  try {
    const v = f();
    return Object.is(v, -0) ? "-0" : typeof v === "bigint" ? v + "n" : String(v);
  } catch (e) {
    return String(e);
  }
};
// substrings
let text = "";
for (let i = 0; i < 400; i++) text += String.fromCharCode(97 + (i % 26)) + i;
const part = text.substring(10, 1100), pp = part.slice(5, -5), ppp = pp.substr(7, 900);
console.log(part.length, pp.length, ppp.length, ppp === text.slice(22, 922), ppp.charCodeAt(3), ppp[899], ppp.indexOf("z25"));
const edited = text.substring(0, 600) + "|" + text.substring(600);
console.log(edited.length, edited.charAt(600), edited.slice(590, 612), edited.replace("|", "") === text);
const wide = text.slice(100, 900) + "中" + text.slice(100, 900);
console.log(wide.length, wide.charCodeAt(800), wide.slice(0, 800) === text.slice(100, 900), wide.slice(801) === wide.slice(0, 800), wide.slice(700, 1500).length);
const m = new Map<string, number>([[text.slice(50, 700), 1]]);
console.log(m.get(text.substring(50, 700)), ({ [text.slice(0, 600)]: 2 } as Record<string, number>)[text.substr(0, 600)], text.slice(0) === text, text.slice(0, 600) < text.slice(0, 601));
let rest = text, cut = 0;
while (rest.length) { rest = rest.substring(37); cut++; }
console.log(cut, text.slice(1, 800).split("a").length, /q(\d+)r/.exec(text.slice(30, 900))![1], JSON.stringify(text.slice(5, 600)).length);

// operators
const vals: any[] = [0, -0, 1, 7.5, -7, NaN, Infinity, 2 ** 53, 2 ** 31, "12", "b", "", null, undefined, true, 10n, [3], { valueOf: () => 5 }, { toString: () => "x" }];
const ops: [string, (a: any, b: any) => any][] = [
  ["-", (a, b) => a - b], ["*", (a, b) => a * b], ["/", (a, b) => a / b], ["%", (a, b) => a % b], ["&", (a, b) => a & b], ["|", (a, b) => a | b], ["^", (a, b) => a ^ b],
  ["<<", (a, b) => a << b], [">>", (a, b) => a >> b], [">>>", (a, b) => (typeof a === "bigint" || typeof b === "bigint" ? 0 : a >>> b)], ["<", (a, b) => a < b], ["<=", (a, b) => a <= b], [">", (a, b) => a > b], [">=", (a, b) => a >= b],
  ["**", (a, b) => (typeof a === "bigint" || typeof b === "bigint" ? 0 : a ** b)], ["+", (a, b) => a + b], ["===", (a, b) => a === b], ["==", (a, b) => a == b],
];
for (const [n, f] of ops) console.log(n, vals.map((a) => vals.map((b) => show(() => f(a, b))).join(" ")).join(";"));
console.log(vals.map((v) => show(() => ++v) + " " + show(() => --v)).join(";"));

// length
const len = (o: any) => o.length;
console.log([[1, 2], "abc", "中", (a: any, b: any) => a, { length: "l" }, new Uint8Array(3), Object.create({ length: 9 }), 5, true, new String("four"), new (class extends Array {})(4)].map(len).join());
console.log(show(() => len(null)), show(() => len(undefined)));

// charCodeAt
const cc = (o: any, i: any) => o.charCodeAt(i);
console.log(cc("abc", 1), cc("abc", 3), cc("abc", -1), cc("abc", NaN), cc("abc", 1.9), cc("abc", "2"), cc("中", 0), cc(new String("xyz"), 0), cc({ charCodeAt: (i: number) => i * 2 }, 21), cc(text.slice(3, 800), 500), show(() => cc(5, 0)));
const old = String.prototype.charCodeAt;
String.prototype.charCodeAt = function (i) { return -old.call(this, i); };
console.log(cc("abc", 1), cc("abc", 0));
String.prototype.charCodeAt = old;
console.log(cc("abc", 1), cc("abc", 0));

// elements
const get = (o: any, k: any) => o[k];
const holey = [1, , 3];
(Array.prototype as any)[1] = "proto";
console.log(get(holey, 1), get(holey, 0), get(holey, 3), get(holey, "2"), get(holey, "length"), get(holey, -1), get(holey, 0.5));
delete (Array.prototype as any)[1];
console.log(get(holey, 1), get("str", 1), get("str", "1"), get("str", 9), get("str", "length"), get({ 1: "n", x: "y" }, 1), get({ x: "y" }, "x"), get(new Uint8Array([4, 5]), 1), get(new Uint8Array([4]), 1), get(new Uint8Array([4]), "0"));
console.log(get({ get g() { return this.h; }, h: 6 }, "g"), get(Object.create({ p: 8 }), "p"), get(new Map([[1, 2]]), "size"), get((a: any) => a, "name"), get({ toString: 1, "-1": 2, "1.5": 3 }, -1), get({ "1.5": 3 }, 1.5), show(() => get(null, "x")), show(() => get(undefined, 0)));
const sym = Symbol("s");
console.log(get({ [sym]: 1 }, sym), get(new Proxy({}, { get: (_, k) => "p:" + String(k) }), "kk"), get([], { toString: () => "length" }));

// Math
for (const x of [1.5, -1.5, -0.5, "2.7", "x", null, undefined, true, [4.4], {}, { valueOf: () => 6.6 }, { valueOf() { throw new Error("vo"); } }, 1n, Symbol("q")] as any[])
  console.log(show(() => Math.floor(x)), show(() => Math.abs(x)), show(() => Math.ceil(x)), show(() => Math.trunc(x)), show(() => Math.sqrt(x)));

// more properties than the inline slots
class Big { [k: string]: any; constructor(n: number) { for (let i = 0; i < n; i++) this["k" + i] = i; } last() { return this.k0 + this.k3 + this.k9 + this.k19; } }
for (const n of [20, 21, 40, 20]) { const b = new Big(n); b.k19 += 100; console.log(b.last(), b.k1, b.k18, b.k19, b.k39); }
const lits = (a: any, b: any) => [[], [a], [a, b], [a, b, a], [a, b, a, b], [a, b, a, b, 5], [1, 2, 3, 4, 5, 6, 7, 8, 9, a]];
for (const l of [...lits("x", 1.5), ...lits(null, {})]) { l.push(l.length); console.log(JSON.stringify(l)); }
// a method that is a callable proxy; not a function at all
const pm: any = { m: new Proxy(function (this: any, a: number) { return [this === pm, a].join(); }, {}), n: 5, o: new Proxy({}, {}) };
console.log(pm.m(3), pm["m"](4), show(() => pm.n(1)), show(() => pm.o()), show(() => pm.zz()));
// parts of long strings, read without a copy and after one
const base = text + text;
for (const [a, b] of [[3, 700], [0, 600], [700, base.length], [1, base.length]] as const) {
  const s: any = base.slice(a, b), t: any = [...base].slice(a, b).join("");
  const ps: any = s.slice(40, -40), pt: any = t.slice(40, -40);
  for (const [x, y] of [[s, t], [ps, pt]] as const)
    console.log(x[0] === y[0], x[x.length - 1] === y[y.length - 1], x[x.length], x.at(-1) === y.at(-1), x.charAt(77) === y.charAt(77), x.codePointAt(5) === y.codePointAt(5), x.indexOf("z"), y.indexOf("z"), x.indexOf("b27", 200), y.indexOf("b27", 200),
      x.indexOf("", 1e9), x.lastIndexOf("a"), y.lastIndexOf("a"), x.startsWith(y.slice(0, 9)), x.endsWith(y.slice(-9)), x.startsWith(y[0], x.length), x.includes(base), x.includes(""), x.substr(-20, 5) === y.substr(-20, 5), x === y, x.length - y.length);
  console.log(ps === pt, ps + "x" === pt + "x", ps.toUpperCase() === pt.toUpperCase(), new Set([ps, pt]).size, ps.trim().length, (ps + s).slice(30, 900) === (pt + t).slice(30, 900), [...ps].length, ps.split("").length, ps.replace(/\d/g, "").length, encodeURIComponent(ps).length, parseInt(ps.replace(/\D+/g, "").slice(0, 6)), ps < s, ps.localeCompare(pt));
}
// regular expressions on parts of long strings
for (const s of [base.slice(5, 900), base.slice(0, 700), [...base].slice(5, 900).join("")]) {
  const g = /([a-c])(\d+)/g, out: string[] = [];
  for (let r; (r = g.exec(s)) && out.length < 4; ) out.push(r[0] + r.index + g.lastIndex + (r.input === s) + r.input.length + Object.keys(r).join());
  const w = /(?<first>^.)(?<rest>.{3})(?<=.{4})/.exec(s)!;
  console.log(out.join(" "), w[0], w.groups!.first, w.groups!.rest, /(?<!.)./.exec(s)!.index, /\d$/.test(s), s.match(/x(\d+)/)![1], s.match(/x(\d+)/g)!.length, s.search(/y\d/), s.replace(/[a-z]/g, "").length, s.split(/\d+/).length, /^[a-z\d]+$/.exec(s)![0] === s, /$/.exec(s)!.index, "x".match(/x/)!.index);
}
// replace with every kind of replacement
class RX extends RegExp { get flags() { return "g" + super.flags.replace("g", ""); } }
for (const s of ["", "aXbXc", "X", "XX", "中X文", "x😀y", base.slice(0, 600)]) {
  const r: string[] = [];
  for (const re of [/X/, /X/g, /(?:)/g, /(?:)/gu, /(X)|(y)/g, /^|$/g, /[^X]+/gy, /./su, /\d+/g])
    for (const to of ["-", "", "$&$&", "[$1$2$$]", "文", (m: string, ...a: any[]) => m + a.length] as any[]) { re.lastIndex = 1; r.push(s.replace(re, to) + re.lastIndex); }
  console.log(s.length > 99 ? r.map((x) => x.length).join() : r.join("|"), s.split(/X/).join("/"), s.split(/(?:)/u).length, s.match(/X/g)?.length, s.length < 99 && s.replace(new RX("X", "g"), "*"), s.replaceAll(/X/g, "=").length);
}
