// Cache module: implements a fixed-capacity LRU cache class; get promotes recency, and set evicts the least recently used key when over capacity.
import type { CacheSnapshot } from "./metrics.ts";
import { CacheMetrics } from "./metrics.ts";

export class LruCache<T> {
  capacity: number;
  map: Map<string, T>;
  metrics: CacheMetrics;

  constructor(capacity: number) {
    this.capacity = capacity;
    this.map = new Map<string, T>();
    this.metrics = new CacheMetrics();
  }

  get(key: string): T | null {
    if (!this.map.has(key)) {
      this.metrics.recordMiss();
      return null;
    }
    const value = this.map.get(key) as T;
    this.map.delete(key);
    this.map.set(key, value);
    this.metrics.recordHit();
    return value;
  }

  set(key: string, value: T): string | null {
    let evicted: string | null = null;
    if (this.map.has(key)) {
      this.map.delete(key);
    } else if (this.map.size >= this.capacity) {
      const oldest = this.map.keys().next().value;
      if (oldest !== undefined) {
        this.map.delete(oldest);
        evicted = oldest;
        this.metrics.recordEvict();
      }
    }
    this.map.set(key, value);
    this.metrics.recordWrite();
    return evicted;
  }

  has(key: string): boolean {
    return this.map.has(key);
  }

  keysOldestFirst(): string[] {
    const keys: string[] = [];
    for (const key of this.map.keys()) {
      keys.push(key);
    }
    return keys;
  }

  size(): number {
    return this.map.size;
  }

  snapshot(): CacheSnapshot {
    return this.metrics.snapshot(this.capacity, this.map.size);
  }
}
