// Looping to push the same constant onto the end of an array: reserve enough once and fill the whole range (codegen/fillpush.rs), with results identical to pushing one by one.
const N = 1000;
const comp: boolean[] = [];
for (let i = 0; i < N; i++) comp.push(false);
console.log(comp.length, comp[0], comp[N - 1]);

// An array that already has elements continues pushing; the start is not 0; the upper bound is ±
const xs: number[] = [7, 8];
for (let i = 3; i < N + 2; i++) xs.push(-1.5);
console.log(xs.length, xs[0], xs[1], xs[2], xs[xs.length - 1]);

// Runs zero iterations
const ys: number[] = [];
for (let i = 5; i < 3; i++) ys.push(1);
console.log(ys.length);

// An array whose elements are stored as int64
const zs: number[] = [];
for (let i = 0; i < 300; i++) zs.push(4);
let s = 0;
for (let i = 0; i < zs.length; i++) s += zs[i];
zs[10] = 9;
console.log(zs.length, s, zs[10]);

// The loop variable's value after use (a let loop variable is not visible; var is not recognized)
var k = 0;
const ws: number[] = [];
for (k = 0; k < 10; k++) ws.push(2);
console.log(k, ws.length);

// The upper bound is a changing length: not recognized (here the loop keeps pushing, stopped by break)
const vs: number[] = [1];
for (let i = 0; i < vs.length; i++) {
  vs.push(0);
  if (vs.length > 20) break;
}
console.log(vs.length);
