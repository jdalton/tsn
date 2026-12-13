// The boundary of the "integer shadow": index variables that cannot be proven to be integers. The variable itself is still a double; the shadow is used only when it happens to be an integer.

// 1. Index read from an array: linked-list-style jumps, stack, queue
const next: number[] = [3, 0, 5, 1, 2, 4];
let p = 0;
let trail = "";
for (let k = 0; k < 12; k++) {
  trail += p;
  p = next[p];
}
const stack: number[] = [];
for (let k = 0; k < 16; k++) stack.push(0);
let top = 0;
stack[top] = 10;
top = top + 1;
stack[top] = 20;
top += 1;
stack[top] = 30;
top++;
let popped = 0;
while (top > 0) {
  top = top - 1;
  popped = popped * 100 + stack[top];
}
console.log("chain", trail, popped, top);

// 2. Index plus/minus a constant: stack[sp - 1], a[i + 1]
const st: number[] = [1, 2, 3, 4, 5, 6, 7, 8];
let sp = 8;
let folded = 0;
while (sp > 1) {
  sp = sp - 1;
  st[sp - 1] = st[sp - 1] * 2 + st[sp];
  folded = st[sp - 1];
}
let i2 = 0;
let diffs = "";
while (i2 + 1 < next.length) {
  diffs += next[i2 + 1] - next[i2] + ",";
  i2 += 2;
}
console.log("offset", folded, sp, diffs, i2);

// 3. The variable becomes a non-integer, NaN, or a very large number partway, then back to an integer: after it returns, the index must still be correct
const vals: number[] = [10, 11, 12, 13, 14, 15, 16, 17];
let x = 2;
let log = "";
log += vals[x] + " ";
x = x + 0.5;
log += x + " ";
x = x * 2;
log += vals[x] + " ";
x = x / 0;
log += x + " ";
x = 3;
log += vals[x] + " ";
x = x - 3.5;
x = x + 4.5;
log += vals[x] + " ";
x = 9007199254740992;
x = x + 1;
x = x - 9007199254740990;
log += x + ":" + vals[x] + " ";
x = NaN;
x = 1;
log += vals[x] + " ";
x = -0;
log += vals[x] + ":" + 1 / x + " ";
x = x + 7;
log += vals[x];
console.log("mode", log);

// 4. Copying and adding between shadows: j = i, j = i + 1, mutual assignment
let a1 = next[2];
let b1 = a1;
let c1 = b1 + 1;
let d1 = c1 - 3;
const t1 = vals[a1] * 1000 + vals[b1] * 100 + vals[c1] * 10 + vals[d1];
a1 = a1 / 2;
b1 = a1;
c1 = b1 + 0.5;
d1 = c1 * 2 - 6;
console.log("copy", t1, a1, b1, c1, d1, vals[c1], vals[d1 + 1], vals[c1 * 2 - 1]);

// 5. The switch value and the charCodeAt index are such variables
const codes: number[] = [2, 0, 1, 2.5, -1, 7, NaN];
let sw = "";
let ci = 0;
while (ci < codes.length) {
  let op = codes[ci];
  switch (op) {
    case 0:
      sw += "zero ";
      break;
    case 1:
      sw += "one ";
      break;
    case 2:
      sw += "two ";
      break;
    case -1:
      sw += "minus ";
      break;
    default:
      sw += "other(" + op + ") ";
  }
  op = op + 1;
  switch (op) {
    case 1:
      sw += "+";
      break;
    case 3.5:
      sw += "?";
      break;
  }
  ci++;
}
const word = "shadow";
let ch = next[1];
let chars = "";
while (ch < 9) {
  chars += word.charCodeAt(ch) + ",";
  ch = ch + 1.5;
}
ch = 4;
chars += word.charCodeAt(ch) + "," + word.charCodeAt(ch + 1) + "," + word.charCodeAt(ch + 2) + "," + word.charCodeAt(ch - 5);
console.log("switch", sw, chars);

// 6. A global variable with a shadow, modified by a function; local variables inside functions; recursion
let cursor = 0;
const ring: number[] = [4, 2, 0, 1, 3];
function advance(steps: number): number {
  let acc = 0;
  for (let s = 0; s < steps; s++) {
    cursor = ring[cursor];
    acc = acc * 10 + cursor;
  }
  return acc;
}
function reset(to: number): void {
  cursor = to;
}
const r1 = advance(4);
reset(1.0);
const r2 = advance(3);
reset(2);
cursor += 1;
cursor -= 3;
cursor++;
console.log("global", r1, r2, cursor, ring[cursor], advance(2));
function bsearch(xs: number[], want: number): number {
  let lo = 0;
  let hi = xs.length - 1;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (xs[mid] === want) return mid;
    if (xs[mid] < want) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1 - lo;
}
const sorted: number[] = [];
for (let k = 0; k < 100; k++) sorted.push(k * 3);
console.log("bsearch", bsearch(sorted, 0), bsearch(sorted, 297), bsearch(sorted, 150), bsearch(sorted, 151), bsearch(sorted, -5), bsearch(sorted, 1000), bsearch([], 1));

// 7. Hand-written heapsort: all indices are computed (2*i+1 and the like), values are swapped around in the array
function heapSort(xs: number[]): void {
  let n = xs.length;
  let start = Math.floor(n / 2) - 1;
  while (start >= 0) {
    let root = start;
    while (true) {
      let child = root * 2 + 1;
      if (child >= n) break;
      if (child + 1 < n && xs[child + 1] > xs[child]) child = child + 1;
      if (xs[root] >= xs[child]) break;
      const t = xs[root];
      xs[root] = xs[child];
      xs[child] = t;
      root = child;
    }
    start--;
  }
  while (n > 1) {
    n--;
    const t = xs[0];
    xs[0] = xs[n];
    xs[n] = t;
    let root = 0;
    while (true) {
      let child = root * 2 + 1;
      if (child >= n) break;
      if (child + 1 < n && xs[child + 1] > xs[child]) child++;
      if (xs[root] >= xs[child]) break;
      const u = xs[root];
      xs[root] = xs[child];
      xs[child] = u;
      root = child;
    }
  }
}
const hs: number[] = [];
let seed = 99;
for (let k = 0; k < 200; k++) {
  seed = (seed * 48271) % 2147483647;
  hs.push((seed % 1000) / 4);
}
heapSort(hs);
let okSorted = true;
for (let k = 1; k < hs.length; k++) if (hs[k] < hs[k - 1]) okSorted = false;
console.log("heap", okSorted, hs[0], hs[1], hs[100], hs[199]);
