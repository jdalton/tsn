type Flags = { ts?: boolean };
abstract class Setter {
  public abstract priority: number;
  public validate<D extends Date>(_d: D, _o?: number): boolean { return true; }
  public abstract set<D extends Date>(date: D, flags: Flags, o: number): D | [D, Flags];
}
class VS<V> extends Setter {
  priority: number;
  private value: V;
  private vv: <D extends Date>(d: D, v: V, o: number) => boolean;
  private sv: <D extends Date>(d: D, f: Flags, v: V, o: number) => D | [D, Flags];
  constructor(value: V,
    vv: <D extends Date>(d: D, v: V, o: number) => boolean,
    sv: <D extends Date>(d: D, f: Flags, v: V, o: number) => D | [D, Flags], p: number) { super(); this.value = value; this.vv = vv; this.sv = sv; this.priority = p; }
  override validate<D extends Date>(d: D, o: number): boolean { return this.vv(d, this.value, o); }
  set<D extends Date>(d: D, f: Flags, o: number): D | [D, Flags] { return this.sv(d, f, this.value, o); }
}
abstract class Parser<V> {
  abstract priority: number;
  run(s: string): VS<V> | null {
    const r = this.parse(s);
    if (r === null) return null;
    return new VS<V>(r, this.validate, this.set, this.priority);
  }
  protected abstract parse(s: string): V | null;
  protected validate<D extends Date>(_d: D, _v: V, _o: number): boolean { return true; }
  protected abstract set<D extends Date>(date: D, flags: Flags, value: V, o: number): D | [D, Flags];
}
class YearP extends Parser<number> {
  priority = 130;
  parse(s: string): number | null { const n = parseInt(s, 10); return isNaN(n) ? null : n; }
  override validate<D extends Date>(_d: D, v: number): boolean { return v > 0; }
  set<D extends Date>(d: D, _f: Flags, v: number): D { d.setUTCFullYear(v); return d; }
}
class HourP extends Parser<{ h: number }> {
  priority = 70;
  parse(s: string): { h: number } | null { return { h: Number(s) }; }
  set<D extends Date>(d: D, f: Flags, v: { h: number }): [D, Flags] { d.setUTCHours(v.h); return [d, f]; }
}
const ps: Setter[] = [];
const y = new YearP().run("2020"); if (y) ps.push(y);
const h = new HourP().run("7"); if (h) ps.push(h);
const bad = new YearP().run("-5"); if (bad) ps.push(bad);
let d = new Date(0);
for (const s of ps) {
  console.log(s.priority, s.validate(d, 1));
  const r = s.set(d, {}, 1);
  if (Array.isArray(r)) { d = r[0]; } else d = r;
  console.log(d.toISOString());
}
