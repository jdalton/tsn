// A generic class with default type arguments whose constructor takes `...args: Ext<P, R>[]` (marked's `Marked(...args: MarkedExtension<P, R>[])`),
// created with no, one, several and spread arguments (codegen/restctor.rs: the rest array is packed in the constructor's element layout).
type Tok = { type: string; raw: string };
interface Hooks<P = string, R = string> { preprocess?: (s: string) => string; postprocess?: (r: R) => R; parse?: (p: P) => P }
interface Ext<P = string, R = string> {
  async?: boolean;
  gfm?: boolean;
  hooks?: Hooks<P, R> | null;
  walkTokens?: ((token: Tok) => void | Promise<void>) | null;
  name?: string;
}
class Opts<P = string, R = string> {
  exts: Ext<P, R>[] = [];
}
export class Kit<P = string, R = string> {
  defaults = new Opts<P, R>();
  constructor(...args: Ext<P, R>[]) {
    this.use(...args);
  }
  use(...args: Ext<P, R>[]): this {
    for (const a of args) this.defaults.exts.push(a);
    return this;
  }
  count(): number { return this.defaults.exts.length; }
  names(): string { return this.defaults.exts.map((e) => e.name ?? "?").join(","); }
}
const k0 = new Kit();
const k1 = new Kit({ name: "a", gfm: true });
const k2 = new Kit<string, string>({ name: "b" }, { name: "c", hooks: { preprocess: (s) => s + "!" } });
const extra: Ext[] = [{ name: "d" }, { async: true }];
const k3 = new Kit(...extra);
function make(): Kit { return new Kit(); }
console.log(k0.count(), k1.names(), k2.names(), k3.names(), make().count());
