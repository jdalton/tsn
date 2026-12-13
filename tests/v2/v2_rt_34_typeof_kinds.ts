// typeof x === "object" / "function" across the kinds of objects (the inline test reads the class's kind; a proxy asks its target)
class K { m() { return 1; } }
function* g() { yield 1; }
const fn = () => 1;
const r1 = Proxy.revocable(function () { return 1; }, {});
const r2 = Proxy.revocable({}, {});
r1.revoke(); r2.revoke();
const vals: unknown[] = [
  null, undefined, 0, 1.5, "s", true, 10n, Symbol("x"),
  {}, [], new K(), K, fn, K.prototype.m, async () => 1, g, g(), new Map(), new Set(), new Date(0), /x/, new Error("e"),
  new Uint8Array(2), new ArrayBuffer(4), Promise.resolve(1), new Proxy({}, {}), new Proxy(fn, {}), new Proxy(new Proxy(K, {}), {}),
  r1.proxy, r2.proxy, Object.create(null), fn.bind(null), Math, JSON, globalThis, new WeakMap(), new String("s"), Object(1n),
];
function count(xs: unknown[]): string {
  let o = 0, f = 0, s = "";
  for (let r = 0; r < 50; r++) for (const v of xs) { if (typeof v === "object") o++; if (typeof v === "function") f++; }
  for (const v of xs) s += (typeof v === "object" ? "o" : typeof v === "function" ? "f" : "-");
  return o + "," + f + "," + s;
}
console.log(count(vals));
