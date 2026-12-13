// property reads whose site's entry 0 is a prototype's key or an absent key, inline (rt/tsn2_opt.h TSN2_GETM_PROTO), and
// (with TSN_V2_HOTGUESS=1) methods of class instances counted as loop callees (predict_class.rs method_guess): every change to a
// prototype (a method replaced, deleted, a key added up the chain, an accessor, setPrototypeOf, Object.prototype) is seen at
// once by a site that has already cached the old answer.
const out: string[] = [];
class Opts { n = 1; }
class Box {
  v: number;
  constructor(v: number) { this.v = v; }
  kind(): string { return "box"; }
  get twice(): number { return this.v * 2; }
}
class LCache {
  hits = 0;
  // an options bag's missing keys (lru-cache's get(k, opts = {}))
  get(k: number, o: any = {}): number {
    const stale = o.allowStale, upd = o.updateAgeOnGet, st = o.status;
    if (stale) this.hits += 100;
    if (upd) this.hits += 10;
    if (st) st.n++;
    return k + this.hits;
  }
  read(b: any): string { return b.kind() + ":" + String(b.tag) + ":" + String(b.twice); }
}
const c = new LCache();
function round(label: string, extra?: () => void): void {
  let s = 0; const st = { n: 0 };
  for (let i = 0; i < 2000; i++) {
    s += c.get(i, i % 500 === 7 ? { allowStale: true, status: st } : undefined);
    if (i === 1000 && extra) extra();
  }
  const b = new Box(3);
  const r: string[] = [];
  for (let i = 0; i < 3; i++) r.push(c.read(b));
  out.push(label + " " + s + " " + c.hits + " " + st.n + " " + r.join(","));
}
round("plain");
round("proto key added", () => { (Object.prototype as any).allowStale = true; });
delete (Object.prototype as any).allowStale;
round("deleted again");
round("tag on Box.prototype", () => { (Box.prototype as any).tag = "T"; });
round("method replaced", () => { Box.prototype.kind = function () { return "BOX"; }; });
round("accessor on Object.prototype", () => { Object.defineProperty(Object.prototype, "updateAgeOnGet", { get() { return 1; }, configurable: true }); });
delete (Object.prototype as any).updateAgeOnGet;
round("own key shadows", () => { (c as any).get = function (k: number) { return -k; }; });
delete (c as any).get;
class Box2 extends Box { kind(): string { return "box2"; } }
round("setPrototypeOf", () => { Object.setPrototypeOf(Box.prototype, { tag: "up" }); });
const bs: any[] = [new Box(1), new Box2(2), Object.create(Box.prototype), new Box(4)];
for (let r = 0; r < 3; r++) {
  const t: string[] = [];
  for (const b of bs) t.push(c.read(b));
  out.push("mixed " + t.join(","));
  if (r === 0) (Box2.prototype as any).tag = "B2";
  if (r === 1) delete (Box2.prototype as any).kind;
}
// absent and inherited keys on frozen / null-prototype / function receivers
const np = Object.create(null); const fz = Object.freeze(new Opts()); const fn = function f() {};
const recv: any[] = [np, fz, fn, new Opts(), { flag: false }];
for (let r = 0; r < 2; r++) {
  const t: unknown[] = [];
  for (let i = 0; i < 1000; i++) { const o = recv[i % recv.length]; if (i < recv.length) t.push(o.flag, o.n, o.toString === Object.prototype.toString); }
  out.push("recv " + JSON.stringify(t));
  if (r === 0) (Opts.prototype as any).flag = "P";
}
console.log(out.join("\n"));
