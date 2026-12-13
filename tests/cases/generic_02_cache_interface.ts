// Testing generic interfaces: use the Cache<T> interface and an in-memory implementation for several rounds of writes, reads, and hit-rate statistics.
interface CacheEntry<T> {
  key: string;
  value: T;
}

interface Cache<T> {
  set(key: string, value: T): void;
  get(key: string): T | null;
  count(): number;
  hitRate(): number;
}

class MemoryCache<T> implements Cache<T> {
  private entries: CacheEntry<T>[] = [];
  private requests: number = 0;
  private hits: number = 0;

  set(key: string, value: T): void {
    for (const entry of this.entries) {
      if (entry.key === key) {
        entry.value = value;
        return;
      }
    }
    this.entries.push({ key, value });
  }

  get(key: string): T | null {
    this.requests++;
    for (const entry of this.entries) {
      if (entry.key === key) {
        this.hits++;
        return entry.value;
      }
    }
    return null;
  }

  count(): number {
    return this.entries.length;
  }

  hitRate(): number {
    return this.requests === 0 ? 0 : this.hits / this.requests;
  }
}

const users = new MemoryCache<string>();
for (let i = 0; i < 40; i++) {
  users.set("u" + (i % 12), "name" + i);
}
let foundChars = 0;
for (let i = 0; i < 90; i++) {
  const value = users.get("u" + (i % 15));
  if (value !== null) foundChars += value.length;
}

const totals = new MemoryCache<number>();
for (let i = 0; i < 25; i++) {
  totals.set("day" + (i % 7), i * 13);
}
let sum = 0;
let misses = 0;
for (let i = 0; i < 60; i++) {
  const value = totals.get("day" + (i % 9));
  if (value === null) misses++;
  else sum += value;
}

const empty = new MemoryCache<number>();
console.log("users", users.count(), "chars", foundChars, "rate", users.hitRate());
console.log("totals", totals.count(), "sum", sum, "misses", misses, "rate", totals.hitRate());
console.log("empty", empty.count(), empty.hitRate(), empty.get("x") === null);
