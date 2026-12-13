// Test #name private fields: a token-bucket rate limiter refills tokens at a fixed step.
class TokenBucket {
  #capacity: number;
  #tokens: number;
  #refillPerStep: number;
  #denied: number;
  #granted: number;

  constructor(capacity: number, refillPerStep: number) {
    this.#capacity = capacity;
    this.#tokens = capacity;
    this.#refillPerStep = refillPerStep;
    this.#denied = 0;
    this.#granted = 0;
  }

  #refill(): void {
    this.#tokens = Math.min(this.#capacity, this.#tokens + this.#refillPerStep);
  }

  take(cost: number): boolean {
    if (cost <= 0) {
      this.#denied += 1;
      return false;
    }
    if (cost > this.#tokens) {
      this.#denied += 1;
      return false;
    }
    this.#tokens -= cost;
    this.#granted += 1;
    return true;
  }

  step(count: number): void {
    for (let i = 0; i < count; i++) this.#refill();
  }

  get tokens(): number { return this.#tokens; }
  get denied(): number { return this.#denied; }
  get granted(): number { return this.#granted; }
}

const buckets: TokenBucket[] = [new TokenBucket(10, 2), new TokenBucket(4, 1), new TokenBucket(7, 3)];
const costs: number[] = [1, 3, 2, 5, 1, 4];
let accepted = 0;
let rejected = 0;
for (let round = 0; round < 6; round++) {
  for (let b = 0; b < buckets.length; b++) {
    const bucket = buckets[b];
    const cost = costs[(round + b) % costs.length];
    if (bucket.take(cost)) accepted += 1;
    else rejected += 1;
  }
  for (const bucket of buckets) bucket.step(round % 3);
}
let remaining = 0;
for (const bucket of buckets) {
  remaining += bucket.tokens;
  console.log("bucket", bucket.granted, bucket.denied, bucket.tokens);
}
console.log("accepted", accepted, "rejected", rejected, "remaining", remaining);
