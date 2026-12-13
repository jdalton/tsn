// Tests cross-file generic classes and a statistics module: store implements an LRU cache, metrics counts hits/evictions, and main simulates an access sequence.
import type { CacheSnapshot } from "./metrics.ts";
import { hitRatePermille, summaryLine } from "./metrics.ts";
import { LruCache } from "./store.ts";

type Op = "get" | "set";

const sequence: Array<[Op, string]> = [
  ["get", "A"],
  ["set", "A"],
  ["get", "A"],
  ["set", "B"],
  ["set", "C"],
  ["get", "D"],
  ["set", "D"],
  ["get", "B"],
  ["get", "A"],
  ["set", "E"],
  ["get", "C"],
  ["get", "A"],
  ["set", "F"],
  ["get", "E"],
  ["get", "D"],
];

const cache = new LruCache<string>(3);
let step = 0;

console.log("=== LRU 缓存 ===");
console.log("初始 " + summaryLine(cache.snapshot()));

for (const [op, key] of sequence) {
  step += 1;
  if (op === "get") {
    const value = cache.get(key);
    if (value === null) {
      console.log("#" + step + " get " + key + " 未命中");
    } else {
      console.log("#" + step + " get " + key + " = " + value + " 命中");
    }
  } else {
    const evicted = cache.set(key, "值-" + key);
    if (evicted === null) {
      console.log("#" + step + " set " + key + " 写入");
    } else {
      console.log("#" + step + " set " + key + " 写入，淘汰 " + evicted);
    }
  }
  console.log("     顺序 " + cache.keysOldestFirst().join(" < "));
}

const finalSnapshot: CacheSnapshot = cache.snapshot();
console.log("----------");
console.log(summaryLine(finalSnapshot));
console.log("最终键顺序 " + cache.keysOldestFirst().join(" < "));
console.log("A 仍在缓存 " + cache.has("A") + "，B 仍在缓存 " + cache.has("B"));
console.log("总操作 " + step + " 次，命中率千分比 " + hitRatePermille(finalSnapshot));

const hot = new LruCache<number>(2);
hot.set("x", 10);
hot.set("y", 20);
const first = hot.get("x");
const missing = hot.get("z");
console.log("小缓存 x=" + first + " z=" + missing + " 存量 " + hot.size());
console.log("小缓存 " + summaryLine(hot.snapshot()));
