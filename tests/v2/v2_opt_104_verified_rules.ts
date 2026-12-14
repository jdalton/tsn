// End-to-end test for Z3-verified LIR rewrite rules (tools/fv/rules.tsnopt -> src/lir_opt_verified.rs).
// Exercises both range-proven hot paths (where verified rules fire) and IEEE-754 edge values
// (-0, +0, NaN, +/-Infinity, 2^31, 2^53) where preconditions must prevent unsound rewrites.

function fmt(x: number): string {
  if (Number.isNaN(x)) return "NaN";
  if (Object.is(x, -0)) return "-0";
  if (Object.is(x, 0)) return "+0";
  return String(x);
}

// 1. Unconstrained F64 operations (must preserve -0, NaN, +/-Inf exact JS semantics)
function f64AddPosZero(x: number): number { return x + 0.0; }
function f64SubPosZero(x: number): number { return x - 0.0; }
function f64SubNegZero(x: number): number { return x - (-0.0); }
function f64MulOne(x: number): number { return x * 1.0; }
function f64MulNegOne(x: number): number { return x * -1.0; }
function f64MulPosZero(x: number): number { return x * 0.0; }
function f64DoubleNeg(x: number): number { return -(-x); }
function f64SubSelf(x: number): number { return x - x; }
function f64EqSelf(x: number): boolean { return x === x; }

// 2. Unconstrained F64 bitwise / ToInt32 operations
function f64BitOrZero(x: number): number { return x | 0; }
function f64BitAndNegOne(x: number): number { return x & -1; }
function f64BitXorZero(x: number): number { return x ^ 0; }
function f64BitXorSelf(x: number): number { return x ^ x; }
function f64BitAndSelf(x: number): number { return x & x; }
function f64ShlZero(x: number): number { return x << 0; }
function f64DoubleBitOrZero(x: number): number { return (x | 0) | 0; }

// 3. Range-proven safe integer paths (where Z3-proven preconditions hold and rules fire)
function hotProvenLoops(n: number): string {
  let sumAdd = 0;
  let sumSub = 0;
  let sumMul = 0;
  let sumZero = 0;
  let sumSelf = 0;
  let eqCount = 0;
  let bitAcc = 0;
  let ltCount = 0;

  for (let i = 0; i < n; i++) {
    // Non-negative finite integer i in [0, n-1]: no_neg_zero, finite, non_neg, not_nan, is_i32
    const a = (i + 0.0) + (i - 0.0);
    const b = (i * 1.0) + (-(-i));
    const z1 = i * 0.0;
    const z2 = i - i;
    if (i === i) eqCount++;
    if (i < n) ltCount++;

    // Bitwise identities on proven i32 values
    const w = (((i | 0) & -1) ^ 0) << 0;
    const w2 = (w & w) + (w ^ w) + ((i | 0) | 0);

    sumAdd += a;
    sumSub += b - i;
    sumMul += (i + 1) * (i + 2);
    sumZero += z1;
    sumSelf += z2;
    bitAcc = (bitAcc + w2) | 0;
  }

  return [
    fmt(sumAdd),
    fmt(sumSub),
    fmt(sumMul),
    fmt(sumZero),
    fmt(sumSelf),
    String(eqCount),
    String(ltCount),
    String(bitAcc),
  ].join(",");
}

// 4. F64 <-> I64 boundary tests (0 * negative -> -0, 2^53 rounding, i64 safe bounds)
function mulMaybeNegZero(a: number, b: number): number {
  return a * b;
}

function addNearMaxSafe(a: number, b: number): number {
  return a + b;
}

function subNearMaxSafe(a: number, b: number): number {
  return a - b;
}

const edges: number[] = [
  -0.0,
  +0.0,
  1.0,
  -1.0,
  1.5,
  -1.5,
  NaN,
  Infinity,
  -Infinity,
  2147483647,    // 2^31 - 1 (max i32)
  2147483648,    // 2^31 (overflows i32 -> -2147483648)
  -2147483648,   // -2^31 (min i32)
  -2147483649,   // -2^31 - 1
  9007199254740991,  // 2^53 - 1 (MAX_SAFE_INTEGER)
  9007199254740992,  // 2^53
  -9007199254740992, // -2^53
];

for (let i = 0; i < edges.length; i++) {
  const x = edges[i];
  console.log(
    "edge", i,
    fmt(f64AddPosZero(x)),
    fmt(f64SubPosZero(x)),
    fmt(f64SubNegZero(x)),
    fmt(f64MulOne(x)),
    fmt(f64MulNegOne(x)),
    fmt(f64MulPosZero(x)),
    fmt(f64DoubleNeg(x)),
    fmt(f64SubSelf(x)),
    f64EqSelf(x),
  );
  console.log(
    "bit", i,
    fmt(f64BitOrZero(x)),
    fmt(f64BitAndNegOne(x)),
    fmt(f64BitXorZero(x)),
    fmt(f64BitXorSelf(x)),
    fmt(f64BitAndSelf(x)),
    fmt(f64ShlZero(x)),
    fmt(f64DoubleBitOrZero(x)),
  );
}

console.log("hot", hotProvenLoops(200));

// Explicit Object.is(-0) checks on tricky cases
console.log("neg0_add", Object.is(f64AddPosZero(-0.0), +0.0));
console.log("neg0_sub_p0", Object.is(f64SubPosZero(-0.0), -0.0));
console.log("neg0_sub_n0", Object.is(f64SubNegZero(-0.0), +0.0));
console.log("neg0_mul_0", Object.is(mulMaybeNegZero(0, -5), -0.0), Object.is(mulMaybeNegZero(-5, 0), -0.0));
console.log("pos0_mul_0", Object.is(mulMaybeNegZero(0, 5), +0.0));
console.log("neg0_bitor", Object.is(f64BitOrZero(-0.0), +0.0));
console.log("i32_ovf", f64BitOrZero(2147483648), f64BitAndNegOne(2147483648), f64ShlZero(2147483648));
console.log("i53_edge", fmt(addNearMaxSafe(9007199254740992, 1)), fmt(addNearMaxSafe(9007199254740991, 1)), fmt(subNearMaxSafe(-9007199254740992, 1)));
