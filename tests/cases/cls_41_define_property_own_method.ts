// @noble/curves's Field: the prototype is frozen, and a custom sqrt is attached via Object.defineProperty as the instance's own property, shadowing the method on the prototype
interface IF {
  ORDER: bigint;
  sqrt(n: bigint): bigint;
  twice(n: bigint): bigint;
}
type Opts = { sqrt?: (n: bigint) => bigint };
class F implements IF {
  readonly ORDER: bigint;
  constructor(order: bigint, opts: Opts = {}) {
    this.ORDER = order;
    if (typeof opts.sqrt === 'function') Object.defineProperty(this, 'sqrt', { value: opts.sqrt, enumerable: true });
    Object.freeze(this);
  }
  sqrt(n: bigint): bigint {
    return n % this.ORDER;
  }
  twice(n: bigint): bigint {
    return this.sqrt(n) * 2n;
  }
}
Object.freeze(F.prototype);
const a = new F(7n);
const b = new F(7n, { sqrt: (n) => n + 100n });
const fs: IF[] = [a, b];
console.log(a.sqrt(10n), b.sqrt(10n), a.twice(10n), b.twice(10n));
for (const f of fs) console.log(f.sqrt(9n), f.twice(9n));
