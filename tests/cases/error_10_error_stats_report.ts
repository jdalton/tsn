// Test a comprehensive error-handling report: a multi-stage task runs through try/catch/finally, aggregated by error type, retries and cleanup.
interface Job {
  id: number;
  kind: number;
  payload: number;
}
class JobError extends Error {
  kind: string;
  constructor(kind: string, msg: string) {
    super(msg);
    this.kind = kind;
    this.name = "JobError";
  }
}
const jobs: Job[] = [];
for (let i = 0; i < 30; i++) {
  jobs.push({ id: 500 + i, kind: i % 5, payload: ((i * 37) % 91) - 10 });
}
function attempt(job: Job, tries: number): number {
  if (job.payload < 0) throw new JobError("input", "negative payload " + job.payload);
  if (job.kind === 4) throw new JobError("policy", "blocked by policy " + job.id);
  if (job.kind === 0 && tries === 1) throw new JobError("transient", "transient " + job.id);
  return job.payload * (job.kind + 1) + tries;
}
let ok = 0;
let firstTryOk = 0;
let retriedOk = 0;
let failed = 0;
let inputFailures = 0;
let policyFailures = 0;
let otherFailures = 0;
let retryCount = 0;
let cleanups = 0;
let total = 0;
let lastRetry = "";
let lastFailure = "";
for (const job of jobs) {
  let value = 0;
  let done = false;
  try {
    try {
      value = attempt(job, 1);
      firstTryOk++;
      done = true;
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (e instanceof JobError && e.kind === "transient") {
        retryCount++;
        lastRetry = msg;
        value = attempt(job, 2);
        retriedOk++;
        done = true;
      } else {
        throw e;
      }
    }
  } catch (e) {
    failed++;
    const msg = e instanceof Error ? e.message : String(e);
    lastFailure = msg;
    if (e instanceof JobError && e.kind === "input") inputFailures++;
    else if (e instanceof JobError && e.kind === "policy") policyFailures++;
    else otherFailures++;
  } finally {
    cleanups++;
  }
  if (done) {
    ok++;
    total += value;
  }
}

console.log("jobs", jobs.length, "ok", ok, "failed", failed, "total", total);
console.log("firstTryOk", firstTryOk, "retriedOk", retriedOk, "retryCount", retryCount);
console.log("inputFailures", inputFailures, "policyFailures", policyFailures, "otherFailures", otherFailures);
console.log("lastRetry", lastRetry);
console.log("lastFailure", lastFailure);
console.log("cleanups", cleanups, "allHandled", ok + failed === jobs.length && cleanups === jobs.length);
