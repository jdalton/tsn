interface Opts<P = string> { renderer?: Ren<P> | null; parser?: Par<P> | null; gfm?: boolean }
class Ren<P = string> {
  options: Opts<P>;
  parser!: Par<P>;
  constructor(o?: Opts<P>) { this.options = o || {}; }
  text(s: string): P { return ("<" + s + ">") as unknown as P; }
}
class Par<P = string> {
  options: Opts<P>;
  renderer: Ren<P>;
  constructor(o?: Opts<P>) {
    this.options = o || {};
    this.options.renderer = this.options.renderer || new Ren<P>();
    this.renderer = this.options.renderer;
    this.renderer.parser = this;
  }
  static parse<P = string>(xs: string[], o?: Opts<P>) { return new Par<P>(o).parse(xs); }
  parse(xs: string[]): P {
    let out = "";
    for (const x of xs) out += this.renderer.text(x);
    return out as unknown as P;
  }
}
console.log(Par.parse(["a", "b"]));
const p = new Par({ gfm: true });
console.log(p.parse(["c"]), p.renderer.parser === p, p.options.gfm);
