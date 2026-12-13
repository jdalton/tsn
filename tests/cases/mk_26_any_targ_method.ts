class Hooks<P = string> {
  last: P | null = null;
  post(h: P): P { this.last = h; return h; }
}
interface Opts<P = string> { hooks?: Hooks<P> | null }
const anyOpts: Opts<any> = { hooks: new Hooks() };
const h = anyOpts.hooks;
if (h) {
  const r = h.post("x");
  console.log(r, typeof r, h.last);
}
