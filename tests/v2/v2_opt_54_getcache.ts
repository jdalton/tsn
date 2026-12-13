// tsn-opt: -seal
// (changes built-ins in ways the compiler does not see: sealed by default, rt/tsn2_closed.h; this test covers the old inference)
export {};
// One read site sees receivers of many kinds while prototypes change under it: the caches must not keep a stale answer.
const log: string[] = [];
function rd(o: any): any { return o.v; }
function call(o: any): any { return o.m(); }
function rdk(o: any, k: string): any { return o[k]; }
function all(tag: string, xs: any[]): void {
  for (let r = 0; r < 3; r++) {
    const out: string[] = [];
    for (const x of xs) { let s: string; try { s = String(rd(x)); } catch (e) { s = "!" + (e as Error).constructor.name; } out.push(s); }
    for (const x of xs) { let s: string; try { s = String(rdk(x, "v")); } catch (e) { s = "!" + (e as Error).constructor.name; } out.push(s); }
    log.push(tag + r + ":" + out.join(","));
  }
}
class A { v: any = 1; m(): string { return "A.m"; } }
class B { n = 0; get v(): any { return "get" + this.n++; } m(): string { return "B.m"; } }
class C extends B { m(): string { return "C.m" + super.m(); } }
class D { static v = "Dv"; }
class E extends D { static m() { return "E.m"; } }
const nul = Object.create(null); nul.v = "nul";
const px: any = new Proxy({}, { get: (_t, k) => "px" + String(k) });
const xs: any[] = [new A(), new B(), new C(), D, E, nul, Object.create(null), {}, [], "str", 5, true, px, () => 1, new Map(), Symbol.iterator, null, undefined];
all("a", xs);
(Object.prototype as any).v = "OP";
all("b", xs);
Object.defineProperty(Object.prototype, "v", { get(this: any) { return "acc" + typeof this; }, configurable: true });
all("c", xs);
delete (Object.prototype as any).v;
all("d", xs);
(String.prototype as any).v = "SP"; (Number.prototype as any).v = "NP"; (Boolean.prototype as any).v = "BP";
all("e", xs);
delete (String.prototype as any).v; Object.setPrototypeOf(Number.prototype, { v: "NPP" });
all("f", xs);
Object.setPrototypeOf(Number.prototype, Object.prototype);
all("g", xs);
Object.defineProperty(B.prototype, "v", { value: "data", configurable: true, writable: true });
all("h", xs);
(B.prototype as any).v = "data2";
all("i", xs);
Object.setPrototypeOf(C.prototype, A.prototype);
all("j", xs);
delete (D as any).v;
all("k", xs);
// own keys that come, go and change kind
const o: any = { v: 1 };
all("l", [o]);
delete o.v; all("m", [o]);
Object.defineProperty(o, "v", { get() { return "own"; }, configurable: true }); all("n", [o]);
Object.defineProperty(o, "v", { value: 9 }); all("o", [o]);
Object.setPrototypeOf(o, { v: "under" }); delete o.v; all("p", [o]);
// methods of many classes, absent ones, ones replaced
const ms: any[] = [new A(), new B(), new C(), E, { m: () => "own" }, {}, "s", 1];
for (let r = 0; r < 3; r++) {
  for (const x of ms) { try { log.push(String(call(x))); } catch (e) { log.push((e as Error).message); } }
  if (r === 0) (String.prototype as any).m = function (this: any) { return "S" + typeof this; };
  if (r === 1) { (A.prototype as any).m = () => "A2"; delete (String.prototype as any).m; }
}
// index keys and length do not go through the named-key cache
const ks = ["0", "1", "length", "10", "-1", "01", "1e1"];
for (let r = 0; r < 2; r++) for (const x of ["ab", [7, 8], { 0: "z", length: 3, "01": "q" }] as any[]) log.push(ks.map((k) => String(rdk(x, k))).join(" "));
// keys made and dropped in between (a later key may get a dropped one's storage)
const t: any = { a: 1 };
let miss = 0;
for (let i = 0; i < 200000; i++) if (rdk(t, "k" + i) !== undefined) miss++;
for (let i = 0; i < 300; i++) t["k" + i] = i;
let sum = 0;
for (let i = 0; i < 1000; i++) { const x = rdk(t, "k" + i); if (x !== undefined) sum += x; }
// a setter-less getter, a getter that throws, a getter that changes the prototype
const th: any = { get v() { throw new RangeError("g"); } };
class F { get v() { Object.defineProperty(F.prototype, "v", { value: "once", configurable: true }); return "first"; } }
all("q", [th, new F(), new F()]);
console.log(log.join("\n"));
console.log(miss, sum);
