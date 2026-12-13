// Testing JSON inside async functions: parsing after await, parse failure becoming a rejected Promise, handling in then, processing a batch of text concurrently.
interface Job { id: number; payload: string; done: boolean }

function delay(ms: number): Promise<void> {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

async function fetchText(id: number): Promise<string> {
  await delay(5 - id);
  if (id === 3) return '{"id":3,"payload":';
  return JSON.stringify({ id: id, payload: "data-" + id, done: id % 2 === 0 });
}

async function loadJob(id: number): Promise<Job> {
  const text = await fetchText(id);
  const job = JSON.parse(text) as Job;
  await delay(1);
  return job;
}

async function safeLoad(id: number): Promise<string> {
  try {
    const job = await loadJob(id);
    return "job " + job.id + " " + job.payload + (job.done ? " done" : " pending");
  } catch (e) {
    return "job " + id + " failed: " + (e instanceof SyntaxError ? e.name : "other");
  }
}

async function main(): Promise<void> {
  console.log(await safeLoad(1));
  console.log(await safeLoad(2));
  console.log(await safeLoad(3));

  const results = await Promise.all([safeLoad(4), safeLoad(3), safeLoad(0)]);
  for (const r of results) console.log(r);

  const jobs: Job[] = [];
  for (const id of [1, 2, 4]) jobs.push(await loadJob(id));
  const snapshot = JSON.stringify(jobs);
  await delay(1);
  const restored = JSON.parse(snapshot) as Job[];
  console.log(restored.length, restored.map((j) => j.payload).join(","), snapshot === JSON.stringify(restored));

  loadJob(3).then(
    (j) => console.log("unexpected", j.id),
    (e) => console.log("rejected:", (e as Error).message),
  );
  await delay(10);

  const settled = await Promise.allSettled([loadJob(2), loadJob(3)]);
  for (const s of settled) console.log(s.status);
}

main().then(() => console.log("finished"));
console.log("started");
