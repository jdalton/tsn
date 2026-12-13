// Number arrays that store only integers (intarr.rs): elements are read out and used as integers; arrays that other paths may modify do not count.
const stack: number[] = [];
for (let k = 0; k < 16; k++) stack.push(0);
let top = 0;
stack[top] = 0;
top++;
stack[top] = 9;
top++;
const data: number[] = [5, 3, 8, 1, 9, 2, 7, 4, 6, 0];
while (top > 0) {
  top--;
  const hi = stack[top];
  top--;
  const lo = stack[top];
  if (lo >= hi) continue;
  let i = lo;
  let j = hi;
  const p = data[(lo + hi) >> 1];
  while (i <= j) {
    while (data[i] < p) i++;
    while (data[j] > p) j--;
    if (i <= j) {
      const t = data[i];
      data[i] = data[j];
      data[j] = t;
      i++;
      j--;
    }
  }
  if (lo < j) { stack[top] = lo; top++; stack[top] = j; top++; }
  if (i < hi) { stack[top] = i; top++; stack[top] = hi; top++; }
}
console.log(data.join(","));

// Interpreter: the program array is read-only, pc comes from an array element
const prog: number[] = [0, 3, 1, 4, 2, 6, 3, 0];
let pc = 0;
let steps = 0;
let acc = 0;
while (pc < prog.length && steps < 100) {
  const op = prog[pc];
  acc = acc * 3 + op;
  pc = pc + 1 < prog.length && prog[pc + 1] > pc ? prog[pc + 1] : pc + 2;
  steps++;
}
console.log(pc, steps, acc);

// Arrays passed to functions: the function may write non-integers into them, so they cannot be treated as integers
function poke(a: number[]): void {
  a[1] = 0.5;
}
const xs: number[] = [1, 2, 3];
poke(xs);
const x1 = xs[1];
console.log(x1 * 4, xs[1] + 1);

// Ones that have had a non-integer written in: do not count
const ys: number[] = [1, 2];
ys.push(2.5);
let s = 0;
for (let i = 0; i < ys.length; i++) s += ys[i] * 2;
console.log(s);

// pop, indexOf, includes, slice, join, sort, reverse do not write new values
const zs: number[] = [4, 1, 3];
zs.push(2);
zs.sort();
zs.reverse();
const last = zs.pop();
const first = zs[0];
console.log(first + 1, last, zs.indexOf(3), zs.includes(1), zs.slice(1).join("|"));

// Large integers: near 2^53
const big: number[] = [9007199254740991, -9007199254740991];
const b0 = big[0];
const b1 = big[1];
console.log(b0 + b1, b0 - 1, b1 + 1);

// Out-of-bounds read: undefined (typed as number)
const ws: number[] = [1, 2, 3];
const w = ws[5];
console.log(w === undefined, String(w));

// Read-only array parameter: the contents come from the array passed in at the call site
function sumAt(code: number[], start: number): number {
  let pc = start;
  let total = 0;
  while (pc < code.length) {
    const op = code[pc];
    pc = pc + 1;
    total += op * pc;
    if (op === 0) pc = code[pc];
  }
  return total;
}
const code1: number[] = [3, 1, 0, 6, 2, 4, 5];
console.log(sumAt(code1, 0), sumAt([1, 2, 3], 1));
// The parameter is written inside the function: does not count
function bump(a: number[]): number {
  a[0] = a[0] + 0.25;
  return a[0];
}
const code2: number[] = [1, 2];
console.log(bump(code2), code2[0] * 2);
