// A class declared inside a function runs again on every call: each run is a new class with its own prototype (the runtime
// shares their hidden classes, REPORT-v2mega), and a change to one prototype is not seen through the other.
function make(tag: string) {
  class Box {
    v: number;
    constructor(v: number) { this.v = v; }
    get() { return tag + ":" + this.v; }
    twice() { return this.v * 2; }
  }
  class Big extends Box {
    get() { return "big " + super.get(); }
  }
  return { Box, Big };
}
const a = make("a"), b = make("b");
const xa = new a.Box(1), xb = new b.Box(2), ya = new a.Big(3);
console.log(xa.get(), xb.get(), ya.get(), ya.twice());
console.log(xa instanceof a.Box, xa instanceof b.Box, ya instanceof a.Box, ya instanceof b.Box);
console.log(a.Box.prototype === b.Box.prototype, a.Box.prototype.get === b.Box.prototype.get);
(a.Box.prototype as any).extra = function () { return "extra " + this.v; };
console.log(typeof (xa as any).extra, typeof (xb as any).extra, (ya as any).extra());
delete (a.Box.prototype as any).twice;
console.log(typeof xa.twice, xb.twice(), typeof ya.twice);
(b.Box.prototype as any).get = function () { return "patched"; };
console.log(xa.get(), xb.get());
// many runs, read through one site: a megamorphic site whose classes come in runs
let s = 0;
for (let r = 0; r < 40; r++) {
  const k = make("r" + r);
  const o = new k.Box(r);
  for (let i = 0; i < 5; i++) s += o.twice() + o.get().length;
}
console.log(s, Object.keys(a.Box.prototype), Object.getOwnPropertyNames(b.Box.prototype));
