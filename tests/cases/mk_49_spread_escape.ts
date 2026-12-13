// A closure stored into a field of a local object, which is then spread into a longer-lived object (marked's use: opts.walkTokens = function ...; this.defaults = { ...this.defaults, ...opts })
interface O { f?: (() => string) | null; n?: number }
class K {
  d: O = {};
  add(s: string) {
    const opts: O = {};
    const tag = s + "!";
    opts.f = function () { return tag; };
    this.d = { ...this.d, ...opts };
  }
}
function burn(n: number): number {
  let t = 0;
  for (let i = 0; i < n; i++) {
    const o = { a: i, b: i * 2, g: () => i + 1 };
    t += o.g() + o.b;
  }
  return t;
}
const k = new K();
k.add("a");
console.log(burn(50));
console.log(k.d.f ? k.d.f() : "none");
