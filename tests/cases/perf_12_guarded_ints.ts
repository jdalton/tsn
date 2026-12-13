// Integer arithmetic on shadowed variables (try computing as integers first, and recompute as double if the check fails):
// Every case that makes the check fail must be exercised, with results byte-for-byte identical to Node (-0 is marked separately).
function show(v: number): string {
  if (v === 0 && 1 / v < 0) return "-0";
  return "" + v;
}
const vals: number[] = [0, -0, 1, -1, 2, 7, -7, 13, 0.5, -2.5, 1000003, 94906267, 3037000500, 9007199254740991, 9007199254740992, -9007199254740992, 9007199254740994, 1e21, 1e308, NaN, Infinity, -Infinity];

// 1. Various expressions on two variables: a and b are read from an array (as double), and the result variable carries a shadow
let line = "";
let acc = 0;
for (let i = 0; i < vals.length; i++) {
  for (let j = 0; j < vals.length; j++) {
    let a = vals[i];
    let b = vals[j];
    let t = 0;
    t = (a * 7 + b) % 13;
    line += show(t) + " ";
    t = (a + b) % b;
    line += show(t) + " ";
    t = (a * b) % 1000003;
    line += show(t) + " ";
    t = (a - b * 3) % 97;
    line += show(t) + " ";
    t = (-a + b) % 5;
    line += show(t) + " ";
    t = a % (b + 1);
    line += show(t) + " ";
    // Compound assignment
    a %= b;
    line += show(a) + " ";
    a = vals[i];
    a *= b;
    line += show(a) + " ";
    a = vals[i];
    a += b * 2;
    a -= b;
    a %= 1000;
    line += show(a) + " ";
    b = b * b + a;
    b %= 7;
    line += show(b) + ";";
    acc = (acc * 31 + line.length) % 1000000007;
  }
  if (i % 4 === 3) {
    console.log("r" + i, line.length, acc);
    console.log(line.slice(0, 400));
    line = "";
  }
}
console.log("tail", line.length, acc, line.slice(0, 300));

// 2. Accumulated multiplication and addition going past 2^53 and then a modulo: any step that goes out of range must follow double rounding
let p = 1;
let s = 0;
let trace = "";
for (let k = 1; k <= 60; k++) {
  p = p * 3 + k;
  s = (s + p) % 1000000007;
  if (k % 6 === 0) trace += p + ":" + s + " ";
}
let q = 1;
let u = 0;
for (let k = 0; k < 70; k++) {
  q = (q * 94906267) % 9007199254740881;
  u = (u * 2 + q) % 1000003;
}
let w = 9007199254740000;
let wsum = 0;
for (let k = 0; k < 2000; k++) {
  w = w + 1;
  wsum = (wsum + w) % 999983;
}
console.log("big", trace, q, u, w, wsum);

// 3. Hand-written number parsing: normal numbers, ones with a decimal point (become non-integers), very long ones (beyond 2^53), empty
function parse(text: string): string {
  let num = 0;
  let scale = 0;
  let sum = 0;
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c === 44) {
      sum = (sum + num) % 1000000007;
      out += num + "|";
      num = 0;
      scale = 0;
    } else if (c === 46) {
      scale = 1;
    } else if (c === 45) {
      num = -num;
    } else if (scale > 0) {
      scale = scale * 10;
      num = num + (c - 48) / scale;
    } else {
      num = num * 10 + (c - 48);
    }
  }
  return out + " sum=" + sum;
}
console.log("parse", parse("12,345,0,,007,3.25,10.5,99999999999999999999,123456789012345678,-,5,1e3,"));

// 4. Variables used as indices also participate in integer arithmetic: ring buffer, hash probing
const ring: number[] = [];
for (let k = 0; k < 16; k++) ring.push(k * k);
let head = 5;
let tail = 0;
let rsum = 0;
for (let k = 0; k < 100; k++) {
  head = (head + 7) % ring.length;
  tail = (tail * 5 + 3) % 16;
  rsum = (rsum * 3 + ring[head] - ring[tail]) % 1000003;
  ring[tail] = (ring[tail] + k) % 251;
}
const slots: number[] = [];
for (let k = 0; k < 32; k++) slots.push(-1);
let placed = 0;
let probes = 0;
for (let key = 1; key <= 20; key++) {
  let at = (key * 2654435761) % 32;
  while (slots[at] !== -1) {
    at = (at + 1) % 32;
    probes++;
  }
  slots[at] = key;
  placed++;
}
console.log("ring", head, tail, rsum, ring.join(","), placed, probes, slots.join(","));

// 5. The divisor is a variable: may be 0, negative, or non-integer
const divs: number[] = [5, 0, -3, 2.5, 1, 1000000007];
let d = 17;
let dl = "";
for (let k = 0; k < divs.length; k++) {
  const m = divs[k];
  let x = 100 + k;
  x = (x * 3 + d) % m;
  d = (d * 7 + 1) % 23;
  dl += show(x) + "," + d + " ";
}
console.log("div", dl);

// 6. Various destinations of -0: when a shadowed variable's value is -0, using it as an index, as a switch value, and adding a number to it then using it
const tbl: number[] = [10, 20, 30];
const zs: number[] = [0, -0, 1, -0, 2];
let nz = 0;
let picks = "";
for (let k = 0; k < zs.length; k++) {
  nz = zs[k];
  if (k === 3) nz = nz * 5;
  let label = "";
  switch (nz) {
    case 0:
      label = "zero";
      break;
    case 1:
      label = "one";
      break;
    default:
      label = "other";
  }
  switch (nz + 1) {
    case 1:
      label += "+1";
      break;
    default:
      label += "+?";
  }
  picks += show(nz) + ":" + tbl[nz] + ":" + tbl[nz + 0] + ":" + label + ":" + show(nz % 3) + ":" + show((nz * 5) % 7) + ":" + show(-nz % 2) + ":" + "abc".charCodeAt(nz) + " ";
  nz = (nz + k) % 2;
  picks += show(nz) + " ";
}
console.log("negzero", picks);

// 7. charCodeAt feeding integer arithmetic: out of bounds (empty string, negative index) yields NaN, and it stays NaN afterward
const strs: string[] = ["hello", "a", "", "xyz", "0123456789abcdef", "~", ""];
let hh = 7;
let hl = "";
for (let k = 0; k < strs.length; k++) {
  const t = strs[k];
  hh = (hh * 31 + t.charCodeAt(0) + t.length + t.charCodeAt(t.length - 1)) % 1000000007;
  hl += hh + " ";
  if (hh !== hh) hh = k;
}
let codeSum = 0;
const word = "integer";
for (let k = -2; k < 10; k++) {
  codeSum = (codeSum * 3 + word.charCodeAt(k)) % 1000003;
  if (codeSum !== codeSum) codeSum = 1;
}
console.log("codes", hl, codeSum);

// 8. Integer to string: boundaries at various digit counts, negatives, around 12 digits, concatenated with other strings
const edges: number[] = [0, 9, 10, 99, 100, 999, 1000, 99999, 100000, 999999, 1000000, 99999999, 100000000, 999999999, 1000000000, 99999999999, 100000000000, 999999999999, 1000000000000, 9007199254740991, -1, -10, -999999999999];
let es = "";
let el = 0;
for (let k = 0; k < edges.length; k++) {
  const e = edges[k] % 9007199254740992;
  const t = (e % 1000000000000000) + "";
  es += t + "/" + t.length + " ";
  el = (el + t.length + t.charCodeAt(t.length - 1)) % 1000;
}
let counter = 0;
let digits = 0;
for (let k = 0; k < 2000; k += 7) {
  const t = k * k * 131 + "";
  counter += t.length;
  digits = (digits + t.charCodeAt(0) - 48) % 97;
}
console.log("itoa", es, el, counter, digits, "x" + (12 % 5) + "y" + (1000000 % 7), `${7 % 4}`.length);
