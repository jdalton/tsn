export {};
// Round 4: `v === x` / `v !== x` with x proven a number and v any value (OOp::StrictEqNum): true only for a number equal
// to x. Edges: NaN on either side, -0 / +0, numeric strings, booleans, undefined / null, BigInt, objects with valueOf,
// holes and out-of-range element reads.
const vals: any[] = [32, 32.5, -0, 0, NaN, "32", true, false, undefined, null, 32n, { valueOf: () => 32 }, [32], Infinity];
function eqs(k: number): string {
  let out = "";
  for (let i = 0; i < vals.length; i++) out += (vals[i] === k ? "1" : "0") + (vals[i] !== k ? "1" : "0") + (k === vals[i] ? "1" : "0");
  return out;
}
console.log(eqs(32));
console.log(eqs(0));
console.log(eqs(NaN));
console.log(eqs(1));
console.log(eqs(Infinity));
const src: number[] = [32, 1, 32];
const holey: number[] = [32, , 32] as any;
let n = 0;
for (let i = 0; i < 5; i++) {
  if (src[i] === 32) n++;
  if (holey[i] !== 32) n += 10;
}
console.log("elems", n);
