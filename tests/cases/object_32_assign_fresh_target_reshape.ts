// Object.assign(a freshly built object, source), where the result's shape differs from the target (@noble/curves' ecdh: Object.assign(getWLengths(Fp, Fn), { seed }))
function getWLengths(fp: number, fn: number) {
  return {
    secretKey: fn,
    publicKey: 1 + fp,
    publicKeyHasPrefix: true,
    signature: 2 * fn,
  };
}
const order: string[] = [];
const lengths = Object.assign(getWLengths(32, 32), {
  seed: Math.max(48, 16),
  signature: (order.push('src'), 99),
});
console.log(JSON.stringify(lengths), Object.keys(lengths).join(','));
const { publicKey, seed } = lengths;
console.log(publicKey, seed, lengths.secretKey, Object.freeze(lengths).seed);
const lit = Object.assign({ a: 1, b: 'x' }, { c: [1, 2] });
console.log(lit.a, lit.b, lit.c.length);
