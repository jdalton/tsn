// Test a function registry: look up handlers from an object by name, and support a handler chain in array form.
type Handler = (input: number) => number;

const double: Handler = (n: number): number => n * 2;
const square: Handler = (n: number): number => n * n;
const negate: Handler = (n: number): number => -n;
const half: Handler = (n: number): number => (n - (n % 2)) / 2;

const handlers: Record<string, Handler | undefined> = {
  double: double,
  square: square,
  negate: negate,
  half: half,
};

const chain: Handler[] = [double, square, half];
const requests: string[] = ["double", "square", "negate", "half", "missing", "square"];

let hits = 0;
let misses = 0;
let total = 0;
const trace: string[] = [];
for (let round = 1; round <= 4; round++) {
  for (const name of requests) {
    const handler = handlers[name];
    if (handler === undefined) {
      misses++;
      trace.push(name + "?");
      continue;
    }
    hits++;
    total += handler(round * 2);
    trace.push(name + "=" + String(handler(round)));
  }
}

let chainTotal = 0;
for (let i = 1; i <= 6; i++) {
  let value = i;
  for (const handler of chain) {
    value = handler(value);
  }
  chainTotal += value;
}

console.log("hits", hits, "misses", misses, "total", total);
console.log("chainTotal", chainTotal, "trace", trace.join(","));
console.log("known", handlers["half"] !== undefined, "unknown", handlers["divide"] === undefined);
