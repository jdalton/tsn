// Between two "callable object" types (@noble/curves' CHash and noble-hashes' CHash): one has an extra optional field, and create's signature differs
interface Hash { update(b: number): Hash; digest(): number; }
class Sum implements Hash {
  s = 0;
  update(b: number): Hash { this.s += b; return this; }
  digest(): number { return this.s; }
}
type HashA = {
  (msg: number): number;
  blockLen: number;
  oid?: string;
  create(opts?: undefined): Hash;
};
type HashB = {
  (msg: number): number;
  blockLen: number;
  create(opts?: { dkLen?: number }): any;
};
function mk(): HashA {
  const h = Object.assign((m: number) => new Sum().update(m).digest(), { blockLen: 64, create: () => new Sum() as Hash }, { oid: 'x' });
  return Object.freeze(h);
}
const a: HashA = mk();
function useB(h: HashB, m: number): number {
  return h.create().update(m).update(h.blockLen).digest() + h(m);
}
function useA(h: HashA, m: number): number {
  return h.create().update(m).digest() + h.blockLen;
}
console.log(useB(a, 5));
const b: HashB = a;
console.log(useA(b, 7));
