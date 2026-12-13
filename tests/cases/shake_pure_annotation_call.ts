// A call marked /* @__PURE__ */ used as an initial value whose variable is unused: delete the whole thing (bundler convention), along with functions only it uses.
// (in @noble/curves' secp256k1.ts: `export const schnorr_FROST = /* @__PURE__ */ createFROST(...)`)
function mk(k: number) {
  const o = { base: k, add(x: number): number { return this.base + x; } };
  const other = { base: 2, add: o.add };
  return other;
}
const unused = /* @__PURE__ */ mk(1);
const used = /* @__PURE__ */ Math.max(3, 4);
console.log('ok', used);
