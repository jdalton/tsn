// Named keys of functions and base classes that no function has (`static BASE = new C()`, `f.cache = …`): the solve
// reads the site's own field, or Object.prototype's when absent (predict.rs fn_key_plain), instead of an unknown value
// that makes what the key holds escape. Static fields read before they are defined, missing keys, keys a program puts on
// Function.prototype / Object.prototype, derived classes (their parent's statics), static accessors.
export {};
const out: string[] = [];

class P {
  static early = (P as any).BASE === undefined ? 'undef' : 'def';
  static readonly BASE = new P(1, 2);
  static count = 0;
  x: number;
  y: number;
  constructor(x: number, y: number) { this.x = x; this.y = y; P.count++; }
  add(o: P) { return new P(this.x + o.x, this.y + o.y); }
  static get twice() { return P.BASE.add(P.BASE); }
}
let acc = P.BASE;
for (let i = 0; i < 1000; i++) acc = acc.add(P.BASE);
out.push(`${acc.x},${acc.y} ${P.count} ${P.early} ${P.twice.x}`);
out.push(String((P as any).missing), typeof (P as any).hasOwnProperty, typeof (P as any).call);

class Q extends P {
  static extra = 5;
}
out.push(String(Q.BASE.x), String(Q.extra), String((Q as any).count));

function memo(n: number): number {
  const c = (memo as any).cache as Map<number, number>;
  if (c.has(n)) return c.get(n)!;
  const v = n < 2 ? n : memo(n - 1) + memo(n - 2);
  c.set(n, v);
  return v;
}
(memo as any).cache = new Map<number, number>();
out.push(String(memo(60)), String((memo as any).cache.size));

function plain() { return 1; }
out.push(String((plain as any).tag));
(Function.prototype as any).tag = 'fp';
out.push(String((plain as any).tag), String((P as any).tag));
delete (Function.prototype as any).tag;
Object.defineProperty(Object.prototype, 'peek2', { get() { return typeof this; }, configurable: true });
out.push(String((plain as any).peek2));
delete (Object.prototype as any).peek2;
console.log(out.join('\n'));
