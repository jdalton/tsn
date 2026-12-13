// w-v2v1 (v1's constant arrays, by a LIR plan): an array literal of constants that is only read — `[7, 12, 17, 22][..]` per
// round through a variable that holds one of several literals (noble-hashes' MD5) — is one array per site, made at its first
// evaluation. Reads of other keys (out of range, not an index, inherited names) see a fresh array, as in Node, also through a
// getter on Array.prototype that keeps its receiver; a literal that is stored, returned, compared or mutated stays per
// evaluation.
function rounds(n: number): number {
  let acc = 0;
  for (let i = 0; i < n; i++) {
    let s: number[];
    if (i < 16) s = [7, 12, 17, 22];
    else if (i < 32) s = [5, 9, 14, 20];
    else if (i < 48) s = [4, 11, 16, 23];
    else s = [6, 10, 15, 21];
    acc = (acc + s[i % 4] * (i + 1) + s.length) | 0;
  }
  return acc;
}
console.log(rounds(64), rounds(200));

// (each literal is evaluated in a loop: only those are shared)
function names(k: number): string {
  let r: unknown;
  for (let j = 0; j < 2; j++) {
    const t = ["a", "b", true, null, undefined, 3.5];
    if (t.length > 0) r = t[k];
  }
  return String(r);
}
console.log(names(0), names(2), names(3), names(4), names(5), names(6), names(-1));

// keys that are not indices below the length
function other(k: any): any {
  let r: any;
  for (let j = 0; j < 2; j++) {
    const t = [1, 2, 3];
    if (t.length > 0) r = t[k];
  }
  return r;
}
console.log(other(1), other(3), other("1"), other("x"), other(1.5), typeof other("map"), other("length"));

// a getter on Array.prototype sees a fresh receiver each time
const seen: any[] = [];
Object.defineProperty(Array.prototype, 7, {
  get() {
    seen.push(this);
    return this.length;
  },
  configurable: true,
});
function pick(k: number): any {
  let r: any;
  for (let j = 0; j < 1; j++) {
    const t = [10, 20];
    if (t.length > 0) r = t[k];
  }
  return r;
}
console.log(pick(7), pick(7), pick(0), seen.length, seen[0] === seen[1], seen[0].join());
seen[0][0] = 99;
console.log(pick(0), pick(7), seen[2][0]);
delete (Array.prototype as any)[7];

// the same in a loop (its fast copy reads the element in range; past the length the ordinary copy reads a fresh array)
const seen2: any[] = [];
Object.defineProperty(Array.prototype, 3, {
  get() {
    seen2.push(this);
    return -1;
  },
  configurable: true,
});
function loopPick(n: number): number {
  let s = 0;
  for (let k = 0; k < n; k++) {
    const t = [1, 2, 3];
    s += t[k % 4] + t.length;
  }
  return s;
}
console.log(loopPick(8), seen2.length, seen2[0] === seen2[1], seen2[0].length);
delete (Array.prototype as any)[3];
console.log(loopPick(8));

// literals that are seen stay one per evaluation
function fresh(): number[] {
  return [1, 2];
}
const f1 = fresh(), f2 = fresh();
f1[0] = 5;
console.log(f1 === f2, f2[0]);

function mut(n: number): number {
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const t = [1, 2, 3];
    sum += t[0];
    t[0] = 100;
  }
  return sum;
}
console.log(mut(3));

function cond(b: boolean): number {
  let r = 0;
  for (let j = 0; j < 2; j++) {
    const t = b ? [1, 2] : [3, 4];
    r = t ? t[1] + t.length : 0;
  }
  return r;
}
console.log(cond(true), cond(false));

function mixed(b: boolean, x: number[]): number {
  let r = 0;
  for (let j = 0; j < 2; j++) {
    const t = b ? [1, 2] : x;
    r = t[0];
  }
  return r;
}
console.log(mixed(true, [8]), mixed(false, [8]));
