// a?.b where b's type can only be undefined (msgpack's `(options as { context: C } | undefined)?.context`, C = undefined): the result is always undefined
type Opts = { depth?: number };
class Holder<C = undefined> {
  context: C;
  depth: number;
  constructor(options?: Opts) {
    let calls = 0;
    const get = () => { calls++; return options; };
    this.context = (get() as { context: C } | undefined)?.context as C;
    this.depth = options?.depth ?? 1;
    console.log("calls", calls);
  }
}
const h = new Holder({ depth: 3 });
const h2 = new Holder();
console.log(h.context === undefined, h.depth, h2.context === undefined, h2.depth);
