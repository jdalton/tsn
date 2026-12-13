// Metrics module: accumulates the cache's hit, miss, eviction and write counts, and generates deterministic summary text.
export interface CacheSnapshot {
  capacity: number;
  size: number;
  hits: number;
  misses: number;
  evictions: number;
  writes: number;
}

export class CacheMetrics {
  hits: number;
  misses: number;
  evictions: number;
  writes: number;

  constructor() {
    this.hits = 0;
    this.misses = 0;
    this.evictions = 0;
    this.writes = 0;
  }

  recordHit(): void {
    this.hits += 1;
  }

  recordMiss(): void {
    this.misses += 1;
  }

  recordEvict(): void {
    this.evictions += 1;
  }

  recordWrite(): void {
    this.writes += 1;
  }

  snapshot(capacity: number, size: number): CacheSnapshot {
    return {
      capacity,
      size,
      hits: this.hits,
      misses: this.misses,
      evictions: this.evictions,
      writes: this.writes,
    };
  }
}

export function hitRatePermille(snapshot: CacheSnapshot): number {
  const lookups = snapshot.hits + snapshot.misses;
  if (lookups === 0) return 0;
  return Math.floor((snapshot.hits * 1000) / lookups);
}

export function summaryLine(snapshot: CacheSnapshot): string {
  const rate = hitRatePermille(snapshot);
  return (
    "容量 " +
    snapshot.capacity +
    " 存量 " +
    snapshot.size +
    " 命中 " +
    snapshot.hits +
    " 未命中 " +
    snapshot.misses +
    " 淘汰 " +
    snapshot.evictions +
    " 写入 " +
    snapshot.writes +
    " 命中率 " +
    Math.floor(rate / 10) +
    "." +
    (rate % 10) +
    "%"
  );
}
