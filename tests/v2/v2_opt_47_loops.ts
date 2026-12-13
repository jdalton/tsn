export {};
// integer shadows of indices, switches on numbers, loop values known to be numbers, module variables as values of the init
const code: number[] = [0, 1, 2, 3, 4, 5, 6, 1, 2, 9, -1, 1.5, NaN, -0, 2147483648, 4294967296];
function run(c: number[], n: number): string {
  let pc = 0, acc = 0;
  const log: string[] = [];
  while (pc < n) {
    const op = c[pc];
    if (op === 0) { acc += 1; }
    else if (op === 1) { acc += 10; }
    else if (op === 2) { acc *= 2; pc++; }
    else if (op === 3) { acc -= 3; }
    else if (op === 4) { log.push("four"); }
    else if (op === 5) { acc = acc % 7; }
    else if (op === -1) { log.push("neg"); }
    else { log.push(String(op)); }
    pc++;
  }
  return acc + " " + log.join(",");
}
console.log(run(code, code.length), run(code, code.length + 3));
function sw(x: any): string {
  switch (x) {
    case 0: return "zero";
    case 1: return "one";
    case 1: return "dup";
    case 2: return "two";
    case 3: return "three";
    case "3": return "str";
    case 4: return "four";
    default: return "other";
  }
}
console.log([0, -0, 1, 2, 3, "3", 4, 1.5, NaN, true, null, undefined, 2147483649, -4294967294].map(sw).join(" "));

// indices that stop being small integers, or integers at all, in the middle of a loop
function walk(a: number[], start: number, step: number, n: number): string {
  let i = start, s = 0, miss = 0;
  for (let k = 0; k < n; k++) {
    const v = a[i];
    if (v === undefined) miss++; else s += v;
    i += step;
  }
  return s + "/" + miss + "/" + i;
}
const ten = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
for (const [st, d] of [[0, 1], [0, 0.5], [-3, 1], [9, -1], [4503599627370490, 1], [9007199254740990, 1], [-0, 0], [NaN, 1], [0, Infinity], [1e300, -1e300]]) console.log(walk(ten, st, d, 12));
function chase(next: any[], n: number): string {
  let i: any = 0;
  let path = "";
  for (let k = 0; k < n; k++) {
    path += i + ">";
    i = next[i];
  }
  return path + i;
}
console.log(chase([2, 3, 1, 0], 9), chase([1, 2.5, 3], 4), chase([1, "2", 0], 5), chase([1, undefined, 0], 4), chase([1, -0, 2], 5));

// a quicksort of doubles, NaN-free and with holes / strings turning up late
function qs(a: any[], lo: number, hi: number): void {
  let i = lo, j = hi;
  const p = a[(lo + hi) >> 1];
  while (i <= j) {
    while (a[i] < p) i++;
    while (a[j] > p) j--;
    if (i <= j) { const t = a[i]; a[i] = a[j]; a[j] = t; i++; j--; }
  }
  if (lo < j) qs(a, lo, j);
  if (i < hi) qs(a, i, hi);
}
for (const a of [[5, 3, 9.5, -1, 0, 3], ["b", "a", "c"], [3, "1", 2], [1, 2, 3, 4, 5, 6, 7, -8]] as any[][]) { qs(a, 0, a.length - 1); console.log(JSON.stringify(a)); }

// module variables only the init touches, and ones a function sees
let total = 0, label = "";
let seen = 1;
function peek(): number { return seen; }
for (let i = 0; i < 10; i++) { total += i; label += i; if (i % 3 === 0) seen += peek(); }
console.log(total, label, seen, peek());
let late: number;
try { late = 4; if (total > 3) throw new Error("x"); late = 5; } catch { late = 6; } finally { total++; }
console.log(late, total);
let tdz = 3;
for (let i = 0; i < 3; i++) { let q = tdz; tdz = q * 2 + i; }
console.log(tdz);
const objs = Array.from({ length: 4 }, (_, i) => ({ i, f: () => i + tdz }));
tdz = 100;
console.log(objs.map((o) => o.f()).join());
