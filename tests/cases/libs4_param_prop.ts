// tsn-node-flags: --experimental-transform-types
// Parameter properties: the argument is stored into an instance field and must live as long as the instance (lifetime analysis must know about this store)
interface Cfg { name: string; n: number[] }
class Holder {
  count = 0;
  constructor(public cfg: Cfg, private readonly tag: string, public opt?: number) {}
  show() { this.count++; return this.tag + ":" + this.cfg.name + "=" + this.cfg.n.join("+") + (this.opt ?? "-") + "#" + this.count; }
}
class Sub extends Holder {
  constructor(cfg: Cfg, protected extra: number[]) { super(cfg, "sub"); }
  more() { return this.show() + "/" + this.extra.join(""); }
}
const hs: Holder[] = [];
function make(i: number): Holder { return new Holder({ name: "h" + i, n: [i, i + 1] }, "t" + i, i % 2 ? i : undefined); }
function fill() { for (let i = 0; i < 50; i++) hs.push(make(i)); }
fill();
function churn() { let s = 0; for (let i = 0; i < 1000; i++) { const o = { a: [i, i, i], s: "x" + i }; s += o.a[1] + o.s.length; } return s; }
console.log(churn());
console.log(hs.slice(45).map((h) => h.show()).join(","));
function mk2(): Sub { const s = new Sub({ name: "s", n: [7] }, [1, 2, 3]); return s; }
const s2 = mk2();
churn();
console.log(s2.more(), JSON.stringify(s2), JSON.stringify(hs[1]));
