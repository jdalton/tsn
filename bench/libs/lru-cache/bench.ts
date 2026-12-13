// Library perf gate (bench/libs): lru-cache set/get/has/delete with eviction, 1.5M operations on a 10k-entry cache.
import { LRUCache } from './src/index.ts';

const c = new LRUCache<string, number>({ max: 10000 });
let x = 12345, hit = 0, miss = 0, sum = 0;
for (let i = 0; i < 500000; i++) {
  x = (x * 1103515245 + 12345) & 0x7fffffff;
  const k = 'k' + (x % 30000);
  const v = c.get(k);
  if (v === undefined) { miss++; c.set(k, i); } else { hit++; sum = (sum + v) % 1000000007; }
  if (i % 7 === 0) c.delete('k' + ((x >> 3) % 30000));
  if (c.has('k' + (i % 30000))) sum = (sum + 1) % 1000000007;
}
console.log('lru', c.size, hit, miss, sum);
