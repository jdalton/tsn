// Test retry and fallback after catch: on the first failure retry with conservative parameters, and if the retry still fails return a default value and count.
interface Job {
  id: number;
  size: number;
}

const jobs: Job[] = [];
for (let i = 0; i < 22; i++) {
  jobs.push({ id: 300 + i, size: (i * 11) % 140 });
}

function runOnce(size: number, attempt: number): number {
  if (size <= 0) throw new Error("bad size " + size);
  if (size > 120) throw new Error("too large always " + size);
  if (size > 80 && attempt === 1) throw new Error("too large on first attempt " + size);
  return size * (attempt === 1 ? 2 : 1) + attempt;
}

let ok = 0;
let firstTryOk = 0;
let retriedOk = 0;
let fallback = 0;
let attempts = 0;
let degraded = 0;
let total = 0;
let lastError = "";
let lastRetryError = "";

for (const job of jobs) {
  let value = 0;
  let done = false;
  attempts++;
  try {
    value = runOnce(job.size, 1);
    firstTryOk++;
    done = true;
  } catch (e) {
    lastError = e instanceof Error ? e.message : String(e);
    attempts++;
    const safe = job.size > 80 ? 60 : job.size;
    try {
      value = runOnce(safe, 2);
      retriedOk++;
      degraded += job.size - safe;
      done = true;
    } catch (e2) {
      lastRetryError = e2 instanceof Error ? e2.message : String(e2);
      value = 7;
      fallback++;
      done = true;
    }
  }
  if (done) {
    ok++;
    total += value;
  }
}

console.log("jobs", jobs.length, "ok", ok, "attempts", attempts);
console.log("firstTryOk", firstTryOk, "retriedOk", retriedOk, "fallback", fallback);
console.log("degraded", degraded, "total", total);
console.log("lastError", lastError);
console.log("lastRetryError", lastRetryError);
console.log("allHandled", firstTryOk + retriedOk + fallback === jobs.length);
