// Test memoize caching: a closure holds the cache table, hit count and miss count.
type Compute = (n: number) => number;

interface Memo {
  run: (n: number) => number;
  hits: () => number;
  misses: () => number;
  size: () => number;
}

function memoize(fn: Compute): Memo {
  const cache: Record<number, number | undefined> = {};
  let hitCount = 0;
  let missCount = 0;
  let entries = 0;
  return {
    run: (n: number): number => {
      const cached = cache[n];
      if (cached !== undefined) {
        hitCount++;
        return cached;
      }
      missCount++;
      const value = fn(n);
      cache[n] = value;
      entries++;
      return value;
    },
    hits: (): number => hitCount,
    misses: (): number => missCount,
    size: (): number => entries,
  };
}

function collatzSteps(n: number): number {
  let steps = 0;
  let x = n;
  while (x !== 1) {
    x = x % 2 === 0 ? x / 2 : 3 * x + 1;
    steps++;
  }
  return steps;
}

const memo = memoize(collatzSteps);
const queries: number[] = [7, 7, 11, 7, 27, 11, 27, 6, 6, 7, 12, 27, 12, 6];
let sum = 0;
let max = 0;
for (const n of queries) {
  const value = memo.run(n);
  sum += value;
  if (value > max) max = value;
}
console.log("sum", sum, "max", max);
console.log("hits", memo.hits(), "misses", memo.misses(), "size", memo.size());
console.log("allCached", memo.hits() + memo.misses() === queries.length);
console.log("repeatSame", memo.run(7) === memo.run(7));
