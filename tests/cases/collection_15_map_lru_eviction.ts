// Test implementing LRU with Map's insertion order: reinsert on hit, evict the oldest key when full.
const capacity = 3;
const cache = new Map<number, string>();
let hits = 0;
let misses = 0;
let evictions = 0;

function cacheGet(id: number): string | undefined {
  const value = cache.get(id);
  if (value === undefined) {
    misses++;
    return undefined;
  }
  hits++;
  cache.delete(id);
  cache.set(id, value);
  return value;
}

function cachePut(id: number, value: string): void {
  if (cache.has(id)) {
    cache.delete(id);
  } else if (cache.size >= capacity) {
    let oldest: number | undefined = undefined;
    for (const candidate of cache.keys()) {
      oldest = candidate;
      break;
    }
    if (oldest !== undefined) {
      cache.delete(oldest);
      evictions++;
    }
  }
  cache.set(id, value);
}

cachePut(1, "one");
cachePut(2, "two");
cachePut(3, "three");
console.log("get1 " + cacheGet(1));
cachePut(4, "four");
console.log("get2 " + cacheGet(2));
console.log("get3 " + cacheGet(3));
cachePut(5, "five");
console.log("get1 " + cacheGet(1));
console.log("get4 " + cacheGet(4));
cachePut(3, "three-updated");

const keys: string[] = [];
const values: string[] = [];
for (const [id, value] of cache) {
  keys.push(String(id));
  values.push(value);
}
console.log("keys " + keys.join(","));
console.log("values " + values.join(","));
console.log("size " + cache.size + " hits " + hits + " misses " + misses + " evictions " + evictions);
console.log("has2 " + cache.has(2) + " has5 " + cache.has(5) + " get5 " + cache.get(5));
