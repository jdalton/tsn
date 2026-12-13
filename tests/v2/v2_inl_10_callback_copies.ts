export {};
// callback specialization (src/inline_spec.rs): a higher-order function too large to inline gets a copy per callback
// made at the call site; the copy's callback calls are direct. Same output as Node whatever the callback does.
function big(xs: number[], f: (x: number) => number, g: (x: number) => boolean): number {
  let s = 0;
  for (let i = 0; i < xs.length; i++) {
    const v = xs[i];
    if (g(v)) s += f(v);
    else s -= f(v) / 2;
    if (s > 1e9) s = s / 3;
    if (s < -1e9) s = -s / 3;
    if (v % 7 === 0) s += 1;
    else if (v % 11 === 0) s -= 1;
    else if (v % 13 === 0) s *= 1.5;
    if (v % 17 === 0) s += 2;
    else if (v % 19 === 0) s -= 2;
    else if (v % 23 === 0) s *= 0.5;
    if (v % 29 === 0) s += 3;
    else if (v % 31 === 0) s -= 3;
    else if (v % 37 === 0) s *= 1.25;
    if (v % 41 === 0) s += 4;
    else if (v % 43 === 0) s -= 4;
    else if (v % 47 === 0) s *= 0.75;
    if (v % 53 === 0) s += 5;
    else if (v % 59 === 0) s -= 5;
    else if (v % 61 === 0) s *= 1.125;
  }
  return Math.round(s * 1000) / 1000;
}
const xs: number[] = [];
for (let i = 0; i < 200; i++) xs.push(i);
let t = 0;
for (let r = 0; r < 3; r++) {
  t += big(xs, (x) => x * 3, (x) => x % 2 === 0);
  t += big(xs, (x) => x - r, (x) => x > 50 + r); // captures r
  t += big(xs, function (x) { return x / 2; }, (x) => x < 100);
}
console.log(t);

// a callback that returns other kinds, and one that throws
const mixed: any = (x: number) => (x % 50 === 0 ? "s" : x);
console.log(big(xs, mixed, (x) => x % 3 === 0));
try {
  console.log(big(xs, (x) => { if (x === 150) throw new Error("at " + x); return x; }, (x) => true));
} catch (e) {
  console.log("caught", (e as Error).message);
}

// the same function called with a callback that is not made at the call site keeps the generic path
const fs: Array<(x: number) => number> = [(x) => x + 1, (x) => x * x];
for (const f of fs) console.log(big(xs, f, (x) => x % 5 !== 0));

// more callback sets than copies (the rest call the original)
for (let k = 0; k < 7; k++) {
  switch (k) {
    case 0: console.log(big(xs, (x) => x + 0, (x) => x > 0)); break;
    case 1: console.log(big(xs, (x) => x + 1, (x) => x > 1)); break;
    case 2: console.log(big(xs, (x) => x + 2, (x) => x > 2)); break;
    case 3: console.log(big(xs, (x) => x + 3, (x) => x > 3)); break;
    case 4: console.log(big(xs, (x) => x + 4, (x) => x > 4)); break;
    case 5: console.log(big(xs, (x) => x + 5, (x) => x > 5)); break;
    default: console.log(big(xs, (x) => x + 6, (x) => x > 6));
  }
}

// `arguments`, `this`, missing arguments
function hof2(this: any, f: (a: number, b?: number) => number, n: number): string {
  let acc = 0;
  for (let i = 0; i < n; i++) {
    acc += f(i, arguments.length);
    if (acc > 1000) acc -= 1000;
    if (i % 3 === 0) acc += 1;
    if (i % 5 === 0) acc += 2;
    if (i % 7 === 0) acc += 3;
    if (i % 11 === 0) acc += 4;
    if (i % 13 === 0) acc += 5;
    if (i % 17 === 0) acc += 6;
    if (i % 19 === 0) acc += 7;
    if (i % 23 === 0) acc += 8;
    if (i % 29 === 0) acc += 9;
    if (i % 31 === 0) acc += 10;
    if (i % 37 === 0) acc += 11;
    if (i % 41 === 0) acc += 12;
    if (i % 43 === 0) acc += 13;
    if (i % 47 === 0) acc += 14;
    if (i % 53 === 0) acc += 15;
    if (i % 59 === 0) acc += 16;
    if (i % 61 === 0) acc += 17;
    if (i % 67 === 0) acc += 18;
    if (i % 71 === 0) acc += 19;
    if (i % 73 === 0) acc += 20;
    if (i % 79 === 0) acc += 21;
  }
  return acc + " " + typeof this + " " + arguments.length;
}
console.log(hof2((a, b) => a + (b ?? 0), 100));
console.log(hof2((a) => a * 2, 90));
console.log((hof2 as any)((a: number) => a, 10, "extra"));

// the callback parameter reassigned inside: the copy still runs whatever it holds
function reassign(f: (x: number) => number, n: number): number {
  let s = 0;
  for (let i = 0; i < n; i++) {
    if (i === n >> 1) f = (x) => -x;
    s += f(i);
    if (s > 500) s -= 500;
    if (i % 3 === 0) s += 1;
    if (i % 5 === 0) s += 2;
    if (i % 7 === 0) s += 3;
    if (i % 11 === 0) s += 4;
    if (i % 13 === 0) s += 5;
    if (i % 17 === 0) s += 6;
    if (i % 19 === 0) s += 7;
    if (i % 23 === 0) s += 8;
    if (i % 29 === 0) s += 9;
    if (i % 31 === 0) s += 10;
    if (i % 37 === 0) s += 11;
    if (i % 41 === 0) s += 12;
    if (i % 43 === 0) s += 13;
    if (i % 47 === 0) s += 14;
    if (i % 53 === 0) s += 15;
    if (i % 59 === 0) s += 16;
    if (i % 61 === 0) s += 17;
    if (i % 67 === 0) s += 18;
    if (i % 71 === 0) s += 19;
    if (i % 73 === 0) s += 20;
  }
  return s;
}
console.log(reassign((x) => x * 2, 100), reassign((x) => x + 1, 80));
