// Tests string literal unions: map job statuses to levels and retry costs and aggregate them.
type Status = "ok" | "warn" | "err";

interface Job {
  id: number;
  status: Status;
  tries: number;
}

function statusRank(s: Status): number {
  switch (s) {
    case "ok":
      return 0;
    case "warn":
      return 1;
    case "err":
      return 2;
  }
}

function makeJobs(count: number): Job[] {
  const cycle: Status[] = ["ok", "warn", "err", "ok", "err", "ok"];
  const jobs: Job[] = [];
  for (let i = 0; i < count; i++) {
    jobs.push({ id: i + 1, status: cycle[i % cycle.length], tries: (i % 3) + 1 });
  }
  return jobs;
}

const jobs = makeJobs(24);
let ok = 0;
let warn = 0;
let err = 0;
let retries = 0;
let score = 0;
for (const job of jobs) {
  if (job.status === "ok") {
    ok++;
    score += 10;
  } else if (job.status === "warn") {
    warn++;
    score += 5;
  } else {
    err++;
    score -= 2;
  }
  retries += job.tries - 1;
  if (statusRank(job.status) > 1) retries += 2;
}
const label = ok > warn + err ? "healthy" : "degraded";
console.log("jobs", jobs.length, "ok", ok, "warn", warn, "err", err);
console.log("score", score, "retries", retries, "label", label);
console.log("all-ok", jobs.every((job) => job.status === "ok"));
