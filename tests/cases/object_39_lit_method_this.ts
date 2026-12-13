// this in an object-literal method (a const singleton, called only as X.m(...))
function make(k: bigint) {
  let calls = 0;
  const Basic = {
    challenge: (a: bigint, b: bigint): bigint => a * k + b,
    sign(a: bigint): [bigint, bigint] {
      calls++;
      const c = this.challenge(a, 1n);
      return [c, this.twice(c)];
    },
    twice(x: bigint): bigint {
      const f = () => this.challenge(x, x);
      return f() + 0n;
    },
  };
  const r = Basic.sign(5n);
  return `${r[0]} ${r[1]} ${Basic.twice(2n)} ${calls}`;
}
console.log(make(3n));
const Top = {
  base: 10,
  add(x: number): number {
    return this.base + x;
  },
};
console.log(Top.add(5), Top.base);
