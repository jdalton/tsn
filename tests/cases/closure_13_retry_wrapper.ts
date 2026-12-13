// Test a retry wrapper: the wrapper captures the maximum attempts, and the task itself uses a closure to record the remaining failure count.
type Job = (attempt: number) => boolean;
type Reporter = (attempt: number, ok: boolean) => void;

function withRetry(job: Job, maxAttempts: number, report: Reporter): () => boolean {
  return (): boolean => {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const ok = job(attempt);
      report(attempt, ok);
      if (ok) return true;
    }
    return false;
  };
}

function makeFlaky(failures: number): Job {
  let remaining = failures;
  return (attempt: number): boolean => {
    if (remaining > 0) {
      remaining--;
      return false;
    }
    return attempt > 0;
  };
}

interface JobSpec {
  name: string;
  failures: number;
  maxAttempts: number;
}

const specs: JobSpec[] = [
  { name: "clean", failures: 0, maxAttempts: 3 },
  { name: "flaky", failures: 2, maxAttempts: 3 },
  { name: "slow", failures: 4, maxAttempts: 5 },
  { name: "dead", failures: 6, maxAttempts: 4 },
  { name: "recover", failures: 1, maxAttempts: 3 },
];

let successes = 0;
let failures = 0;
let totalAttempts = 0;
let retries = 0;
let deepest = 0;
const outcomes: string[] = [];
for (const spec of specs) {
  const job = makeFlaky(spec.failures);
  let attempts = 0;
  const report: Reporter = (attempt: number, ok: boolean): void => {
    attempts++;
    if (attempt > 1) retries++;
    if (attempt > deepest) deepest = attempt;
  };
  const run = withRetry(job, spec.maxAttempts, report);
  const ok = run();
  totalAttempts += attempts;
  if (ok) successes++;
  else failures++;
  outcomes.push(spec.name + "=" + (ok ? "ok" : "fail") + "/" + String(attempts));
}
console.log("successes", successes, "failures", failures);
console.log("attempts", totalAttempts, "retries", retries, "deepest", deepest);
console.log("outcomes", outcomes.join(","));
console.log("allAccounted", totalAttempts === 15);
