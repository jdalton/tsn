// A Promise with a value inside placed into any (dynamic-value tag 16): can be passed through as-is, truthiness-tested, and typeof'd
function pick(n: number): any {
  if (n > 0) return Promise.resolve("s" + n);
  return "plain" + n;
}
const a = pick(0);
console.log(a);
const b = pick(1);
console.log(typeof b, !!b);
const vs: unknown[] = [b];
console.log(vs.length);
