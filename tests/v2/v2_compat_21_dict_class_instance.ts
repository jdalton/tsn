// A class instance that goes to dictionary mode (extra keys added and deleted on it: nerdamer / algebrite cache on their
// expression objects) still runs its class's methods: fields read and written, methods called, inherited ones too.
export {};
class Expr {
  kind: string; value: number; args: Expr[];
  constructor(kind: string, value: number) { this.kind = kind; this.value = value; this.args = []; }
  power(): number { return this.kind === "pow" ? this.value : 1; }
  bump(d: number): this { this.value += d; return this; }
  describe(): string { return this.kind + ":" + this.value + "/" + this.args.length + "/" + this.power(); }
}
class Sum extends Expr {
  extra = 7;
  constructor(v: number) { super("sum", v); }
  total(): number { return this.value + this.extra + this.args.reduce((a, e) => a + e.value, 0); }
}
function churn(o: any, n: number) { for (let i = 0; i < n; i++) o["tmp" + i] = i; for (let i = 0; i < n; i += 2) delete o["tmp" + i]; }
const out: string[] = [];
const es: Expr[] = [];
for (let i = 0; i < 40; i++) {
  const e: Expr = i % 3 == 0 ? new Sum(i) : new Expr(i % 3 == 1 ? "pow" : "num", i);
  if (i % 2 == 0) churn(e, 12 + (i % 5));
  es.push(e);
}
for (let r = 0; r < 3; r++) for (const e of es) { e.bump(r); if (es.length > 3) e.args.length < 2 && e.args.push(es[(e.value * 7) % es.length]); }
for (const e of es) out.push(e.describe() + (e instanceof Sum ? "=" + e.total() : "") + "#" + Object.keys(e).length);
console.log(out.join(" "));
const d: any = es[0];
console.log(d.tmp1, d.tmp0, "tmp1" in d, "tmp0" in d, Object.keys(d).slice(0, 6).join(), JSON.stringify(Object.getOwnPropertyDescriptor(d, "value")));
d.cache = { hit: 1 }; delete d.cache; d.value = 100;
console.log(d.describe(), d.total(), d.bump(1).value, d.hasOwnProperty("kind"), d.constructor === Sum);
