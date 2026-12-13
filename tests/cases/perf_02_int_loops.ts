// Bounds of an integer loop variable: the range given by the loop condition can only be used when "nobody mutates it between the condition holding and the step".

// 1. The loop variable is mutated in the body (changed to a fraction)
let s1 = 0;
for (let i = 0; i < 10; i++) {
  if (i === 3) i += 2.5;
  s1 += i;
}
console.log("frac", s1);
// The loop variable is multiplied large in the body
let s2 = 0;
for (let i = 1; i < 1e300; i++) {
  i = i * 1000003;
  s2++;
  if (s2 > 60) break;
}
console.log("grow", s2);

// 2. The upper bound is not an integer, or the upper bound is a very large number
let c1 = 0;
for (let i = 0; i < 4.5; i++) c1 += i;
let c2 = 0;
for (let i = 9007199254740988; i <= 9007199254740992; i++) {
  c2++;
  if (c2 > 20) break; // i can no longer be incremented at 2^53, so the condition keeps holding
}
let c3 = 0;
for (let i = 9007199254740988; i < 9007199254740992; i += 1) c3++;
let c4 = 0;
for (let i = 0; i < Infinity; i++) {
  if (i > 5) break;
  c4 += i;
}
console.log("bounds", c1, c2, c3, c4);

// 3. Counting down, a variable step, a negative range
let d1 = 0;
for (let i = 10; i >= -10; i -= 3) d1 = d1 * 2 + i;
let d2 = "";
for (let i = 5; i > -3; i--) d2 += i + ",";
let d3 = 0;
for (let i = 2; i < 40; i++) {
  for (let j = i * 2; j < 40; j += i) d3 += j % (i + 1);
}
let d4 = 0;
for (let i = 0, j = 20; i < j; i++, j--) d4 += j - i;
console.log("down", d1, d2, d3, d4);

// 4. A global variable as the loop variable, mutated by a function called in the body
let g = 0;
let gcount = 0;
function bump(): void {
  g += 0.5;
}
for (g = 0; g < 3; g++) {
  bump();
  gcount++;
}
console.log("global", g, gcount);
let h = 0;
function jump(): void {
  h = h * 1e10 + 1e15;
}
let hcount = 0;
for (h = 0; h < 1e200; h++) {
  jump();
  if (++hcount > 5) break;
}
console.log("global2", h, hcount);

// 5. The loop variable is captured by a closure
const fs: (() => number)[] = [];
for (let i = 0; i < 4; i++) fs.push(() => i * 10);
let cl = 0;
for (let i = 0; i < fs.length; i++) cl += fs[i]();
let cap = 0;
const addCap = (d: number) => {
  cap += d;
};
for (let i = 0; i < 5; i++) addCap(i + 0.25);
console.log("closure", cl, cap);

// 6. The array length is changed in the loop, with length as the upper bound
const arr: number[] = [1, 2, 3];
let seen = 0;
for (let i = 0; i < arr.length; i++) {
  if (arr.length < 9) arr.push(arr[i] * 2);
  seen += arr[i];
}
let trimmed = 0;
for (let i = 0; i < arr.length; i++) {
  if (i === 2) arr.length = 4;
  trimmed += arr[i];
}
console.log("len", seen, arr.length, trimmed, arr.join(","));

// 7. Indices: integer variables, indices computed from integers, indices read from an array (a double)
const data: number[] = [];
for (let i = 0; i < 50; i++) data.push((i * 37) % 50);
let walk = 0;
let pos = 7;
for (let i = 0; i < 200; i++) {
  pos = data[pos];
  walk = (walk * 31 + pos) % 1000003;
}
let pairs = 0;
for (let i = 0; i + 1 < data.length; i += 2) pairs += data[i] * data[i + 1];
let back = 0;
for (let i = data.length - 1; i >= 0; i--) back = (back * 7 + data[i]) % 1000003;
const half = data.length / 2;
console.log("index", walk, pairs, back, data[half], data[half * 2 - 1], data[data.length % 7], data[Math.floor(data.length / 3)]);

// 8. Integer variables in functions: recursion, early return, counting in a while loop
function collatz(start: number): number {
  let n = start;
  let steps = 0;
  while (n !== 1) {
    if (n % 2 === 0) n = n / 2;
    else n = n * 3 + 1;
    steps++;
  }
  return steps;
}
function tri(n: number): number {
  let t = 0;
  for (let i = 1; i <= n; i++) t += i;
  return t;
}
function count(limit: number): number {
  let c = 0;
  for (let i = 0; i < limit; i++) {
    if (i % 3 === 0) continue;
    if (i > 20) return c;
    c++;
  }
  return c;
}
console.log("fn", collatz(27), tri(100), tri(0), tri(2.5), count(10), count(1000), count(-5), count(NaN));
