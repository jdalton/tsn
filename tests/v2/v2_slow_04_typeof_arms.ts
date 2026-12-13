// `typeof X === "<kind>"` decided by what X can be leaves one arm (feature tests of built-in classes, typeof of a
// closure / of a primitive): the other arm's values do not reach the uses. The values must be what Node gives either way.
export {};
function table(n: number): any {
  let t: any;
  if (typeof Int32Array === "function") t = new Int32Array(n); else t = new Array(n);
  for (let i = 0; i < n; i++) t[i] = (i * 2654435761) | 0;
  return t;
}
function mix(t: any, n: number): number {
  let h = 0;
  for (let i = 0; i + 1 < n; i++) h = (h + (t[i] ^ t[i + 1])) | 0;
  return h;
}
const t = table(64);
console.log(mix(t, 64), t instanceof Int32Array, t.length);

// the negated forms and the loose ones
function pick(): string {
  const r: string[] = [];
  if (typeof Uint8Array !== "function") r.push("no-u8"); else r.push("u8");
  if (typeof Float64Array != "undefined") r.push("f64"); else r.push("no-f64");
  if ("function" == typeof Map) r.push("map");
  if (!(typeof Set === "function")) r.push("no-set");
  return r.join(",");
}
console.log(pick());

// values that change kind: nothing may be pruned
let cb: any = undefined;
function call(x: number): string {
  if (typeof cb === "function") return "fn:" + cb(x);
  if (typeof cb === "string") return "str:" + cb;
  if (typeof cb === "undefined") return "undef";
  if (typeof cb === "number") return "num:" + (cb + x);
  if (typeof cb === "object") return cb === null ? "null" : "obj:" + Object.keys(cb).join("");
  return "other:" + typeof cb;
}
const outs: string[] = [call(1)];
cb = (x: number) => x * 2; outs.push(call(2));
cb = "s"; outs.push(call(3));
cb = 7; outs.push(call(4));
cb = null; outs.push(call(5));
cb = { k: 1 }; outs.push(call(6));
cb = true; outs.push(call(7));
cb = 10n; outs.push(call(8));
cb = Symbol("q"); outs.push(call(9));
cb = class A {}; outs.push(typeof cb, String(typeof cb === "function"));
cb = Math.max; outs.push(String(typeof cb === "function"), String(typeof cb !== "object"));
cb = [1, 2]; outs.push(String(typeof cb === "function"), String(typeof cb === "object"));
cb = /x/; outs.push(typeof cb);
cb = new Proxy(function () {}, {}); outs.push(typeof cb);
cb = function* () {}; outs.push(typeof cb);
cb = async () => 1; outs.push(typeof cb);
cb = Object.create(Function.prototype); outs.push(typeof cb);
console.log(outs.join(" "));

// a variable read before its store was seen, a parameter that is always one kind, a declared type that lies
function kind(v: any): string { return typeof v === "string" ? "S" : typeof v === "number" ? "N" : "?"; }
function onlyNum(v: number): string { return typeof v === "number" ? "num" : "not-num:" + typeof v; }
console.log(kind("a"), kind(1), kind(undefined), onlyNum(3), onlyNum("lie" as any), onlyNum(undefined as any));
function late(): string { return typeof lateVar === "function" ? "f" : typeof lateVar; }
var lateVar: any;
console.log(late());
lateVar = () => 0;
console.log(late());

// a bound function, a method, a getter that returns functions or not
const o: any = { m() { return 1; }, get g() { return o.n++ % 2 ? 1 : () => 2; }, n: 0 };
const b = o.m.bind(o);
console.log(typeof b === "function", typeof o.m === "function", typeof o.g === "function", typeof o.g === "function", typeof o.zz === "function");
