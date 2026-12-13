// Test a rate limiter: the closure holds the token count, call count and accept/reject statistics.
interface Limiter {
  allow: () => boolean;
  tokens: () => number;
  accepted: () => number;
  denied: () => number;
  calls: () => number;
}

function makeLimiter(capacity: number, refillEvery: number): Limiter {
  let tokens = capacity;
  let calls = 0;
  let accepted = 0;
  let denied = 0;
  return {
    allow: (): boolean => {
      calls++;
      if (calls % refillEvery === 0 && tokens < capacity) {
        tokens++;
      }
      if (tokens > 0) {
        tokens--;
        accepted++;
        return true;
      }
      denied++;
      return false;
    },
    tokens: (): number => tokens,
    accepted: (): number => accepted,
    denied: (): number => denied,
    calls: (): number => calls,
  };
}

const api = makeLimiter(3, 7);
const batch = makeLimiter(2, 4);
let apiSum = 0;
let batchSum = 0;
let apiMax = 0;
const pattern: string[] = [];
for (let i = 1; i <= 40; i++) {
  if (api.allow()) {
    apiSum += i * 2;
    if (i > apiMax) apiMax = i;
    pattern.push("1");
  } else {
    pattern.push("0");
  }
  if (batch.allow()) {
    batchSum += i;
  }
}
console.log("api", api.accepted(), api.denied(), "sum", apiSum, "max", apiMax);
console.log("batch", batch.accepted(), batch.denied(), "sum", batchSum);
console.log("calls", api.calls(), batch.calls(), "tokens", api.tokens(), batch.tokens());
console.log("pattern", pattern.join(""));
