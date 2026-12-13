// o[symbol] reads through the program's (class, key) cache (REPORT-v2mega): own, inherited, absent, getters, prototypes
// changed while warm, well-known symbols on built-ins, proxies, and typeof tests on every kind of value.
const TYPE = Symbol.for("node.type"), OTHER = Symbol("other");
class Node0 { [TYPE] = "node"; }
class Pair extends Node0 { [TYPE] = "pair"; k = 1; }
class Scalar extends Node0 { [TYPE] = "scalar"; v = 2; }
const proto: any = { [OTHER]: "from proto" };
const plain: any = Object.create(proto);
plain[TYPE] = "plain";
const withGetter: any = { get [TYPE]() { return "getter " + this.n; }, n: 7 };
const vals: any[] = [new Pair(), new Scalar(), new Node0(), plain, withGetter, {}, [], new Map(), function f() {}, "str", 3];
const isPair = (n: any) => !!n && typeof n === "object" && n[TYPE] === "pair";
let out: string[] = [];
for (let r = 0; r < 30; r++) {
  let c = 0;
  for (const v of vals) { if (isPair(v)) c++; if (r === 0) out.push(String(v?.[TYPE]) + "/" + String(v?.[OTHER])); }
  if (r === 0 || r === 29) out.push("pairs " + c);
}
console.log(out.join(" "));
proto[OTHER] = "changed";
(Node0.prototype as any)[OTHER] = "node proto";
console.log(vals.map((v) => String(v?.[OTHER])).join(","));
delete proto[OTHER];
console.log(vals.map((v) => String(v?.[OTHER])).join(","), typeof [][Symbol.iterator], typeof new Map()[Symbol.iterator]);
const px: any = new Proxy({ [TYPE]: "target" }, { get: (t: any, k: any) => (k === TYPE ? "trapped" : t[k]) });
const fpx: any = new Proxy(function () {}, {});
console.log(px[TYPE], typeof px, typeof fpx, typeof null, typeof (() => 1), typeof Object.create(null), typeof class {});
const kinds = [null, undefined, 1, "s", {}, [], () => 0, px, fpx, Symbol(), 10n, true];
console.log(kinds.map((k) => (typeof k === "object" ? "o" : typeof k === "function" ? "f" : "-")).join(""));
