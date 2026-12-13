// delete on an optional field of a field-laid-out object (@noble/curves FROST's DKG round3)
type Secret = { step: number; coefficients?: bigint[]; cache?: string };
function finish(s: Secret): number {
  for (let i = 0; i < (s.coefficients?.length ?? 0); i++) s.coefficients![i] = 0n;
  const r = delete s.coefficients;
  delete s.cache;
  s.step = 3;
  return r ? s.step : -1;
}
const s: Secret = { step: 2, coefficients: [1n, 2n], cache: 'x' };
console.log(finish(s), s.coefficients === undefined, s.cache, s.step);
