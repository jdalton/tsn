type RFn<P = string, R = string> = (this: { p: P }, t: string) => R | false | undefined;
interface RExt<P = string, R = string> { name: string; renderer: RFn<P, R> }
interface TExt { name: string; level: "block" | "inline" }
type Both<P = string, R = string> = RExt<P, R> | TExt | (TExt & RExt<P, R>);
interface Ext<P = string, R = string> { extensions?: Both<P, R>[] | null; gfm?: boolean }
class M<P = string, R = string> {
  exts: Ext<P, R>[] = [];
  constructor(...args: Ext<P, R>[]) { for (const a of args) this.exts.push(a); }
  count(): number { let n = 0; for (const e of this.exts) n += e.extensions?.length ?? 0; return n; }
}
const m = new M();
const m2 = new M({ gfm: true }, { extensions: null });
console.log(m.count(), m2.count(), m2.exts.length);
