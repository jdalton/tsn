// Integer inference boundaries: variables provably integers are stored as integers; those that cannot be proven must compute as double. Results must match Node byte for byte.

// 1. A +/-1 counter stops at 2^53 (2^53 + 1 rounds back to 2^53)
let up = 9007199254740989;
for (let i = 0; i < 6; i++) up++;
console.log("up", up, up === 9007199254740992);
let up2 = 9007199254740990;
for (let i = 0; i < 6; i++) up2 = up2 + 1;
console.log("up2", up2);
let up3 = 9007199254740990;
for (let i = 0; i < 6; i++) up3 += 1;
console.log("up3", up3);
let down = -9007199254740989;
for (let i = 0; i < 6; i++) down--;
console.log("down", down);
let down2 = -9007199254740990;
for (let i = 0; i < 6; i++) down2 -= 1;
console.log("down2", down2);
// The postfix value is the value before the increment
let pv = 9007199254740991;
const before = pv++;
const again = pv++;
console.log("post", before, again, pv, ++pv, pv--, pv);

// 2. A step other than 1: past 2^53 it follows double rounding
let by2 = 9007199254740989;
for (let i = 0; i < 5; i++) by2 += 2;
console.log("by2", by2);
let by3 = 9007199254740985;
for (let i = 0; i < 6; i++) by3 = by3 + 3;
console.log("by3", by3);

// 3. Multiplication overflow: multiplying on and on becomes a large double, ending at Infinity
let m = 1;
for (let i = 0; i < 40; i++) m = m * 7;
console.log("mul", m);
let m2 = 3;
for (let i = 0; i < 700; i++) m2 *= 3;
console.log("mul2", m2);
const big = 94906267;
console.log("sq", big * big, big * big + 1, (big * big) % 1000);
const b53 = 9007199254740991;
const b53a = b53 + 1;
const b53b = b53a + 1;
const b53c = b53a + 2;
console.log("53", b53, b53a, b53b, b53c, 9007199254740993);

// 4. -0: an integer cannot represent it, so it must stay a double
let z = 0;
z = z * -1;
console.log("negzero", z, 1 / z, 1 / z === -Infinity);
const zero = 0;
const neg = -zero;
console.log("neg", neg, 1 / neg);
let zc = 5;
zc = zc - 5;
console.log("poszero", zc, 1 / zc);
const mz = -4 % 2;
console.log("modnegzero", mz, 1 / mz);
let k = -4;
const mz2 = k % 2;
console.log("modnegzero2", mz2, 1 / mz2, k % 3, (k - 3) % 3, -7 % 3, 7 % -3);
k = 0 - 9;
console.log("k", k % 3, 1 / (k % 3), k % 4);

// 5. NaN and division by zero
const d0 = 0;
const r0 = 5 % d0;
console.log("nan", r0, 5 % 0, 0 % 0, (1 - 1) % (2 - 2));
let n0 = 10;
n0 = n0 % 0;
console.log("nan2", n0);
const emptyArr: number[] = [];
const idx0 = 7 % emptyArr.length;
console.log("nan3", idx0);
console.log("div", 7 / 2, Math.floor(7 / 2), Math.floor(7 / d0), Math.floor(-7 / 2), Math.trunc(-7 / 2), Math.floor(d0 / 5), Math.floor(0 / -5), 1 / Math.floor(0 / -5));

// 6. Various signs in the remainder
const xs = [7, -7, 0, 1, -1, 6, -6];
const ys = [3, -3, 1, -1, 7, 2];
let line = "";
for (let i = 0; i < xs.length; i++) {
  for (let j = 0; j < ys.length; j++) {
    const r = xs[i] % ys[j];
    line += r + (r === 0 && 1 / r < 0 ? "(-0)" : "") + " ";
  }
}
console.log("mods", line);
let acc = 17;
acc %= 5;
acc *= 6;
acc -= 20;
acc %= 7;
console.log("compound", acc, 1 / acc);

// 7. Integers and fractions compared and added together
let q = 3;
q = q + 4;
console.log("cmp", q < 7.5, q === 7.0, q == 7, q !== 7, q > 6.999, q >= 7, q <= 6);
console.log("mix", q + 0.5, q / 2, q * 0.1, q - 7.25, `${q}`, "q=" + q, q + "", String(q));

// 8. Declarations without initializers, conditional expressions, Math
let later: number;
later = 5;
later = later * 2 + 1;
const pick = later > 10 ? later - 1 : later + 1;
console.log("later", later, pick, Math.abs(3 - later), Math.min(later, 4), Math.max(later, 40), Math.abs(later - 11), Math.round(later), Math.ceil(later));
const t1 = 1000000007;
const t2 = (t1 * 48271) % 2147483647;
const t3 = (t2 * t2) % 97;
console.log("lcg", t2, t3, (t1 + t2) % 10, Math.floor(t2 / 1000), Math.trunc(t2 / 7), Math.floor(t2 / 7) * 7 + (t2 % 7) === t2);
