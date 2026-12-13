// `return Object.freeze({...}) satisfies Signer`: the literal is built by the return type (Full, with more fields), not by the Signer from satisfies
interface Signer {
  keygen: () => number;
  sign: (m: number) => number;
}
interface Full extends Signer {
  share: (a: number) => number;
  lengths: { a: number };
}
function full(k: number): Full {
  const keygen = () => k;
  const share = (a: number) => a * k;
  const sign = (m: number) => m + k;
  return Object.freeze({ keygen, share, lengths: { a: 1 }, sign }) satisfies Signer;
}
function plain(k: number): Full {
  const o = { keygen: () => k, share: (a: number) => a - k, lengths: { a: 2 }, sign: (m: number) => m * k };
  return (o satisfies Signer);
}
const f = full(3);
const p = plain(5);
console.log(f.keygen(), f.share(2), f.sign(5), f.lengths.a, p.keygen(), p.share(9), p.sign(2), p.lengths.a);
