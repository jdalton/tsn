// Edge case: manually calling an async generator's next(value) / return(): passing values into yield, return values, queued requests, fetching again after it has ended.
const log20: string[] = [];

function wait20(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function* adder20(start: number): AsyncGenerator<number, string, number> {
  let total = start;
  let rounds = 0;
  try {
    while (total < 20) {
      const add = yield total;
      rounds++;
      await wait20(0);
      total += add;
    }
    return "reached " + total + " in " + rounds;
  } finally {
    log20.push("adder cleanup");
  }
}

async function* plain20(n: number): AsyncGenerator<string, void, void> {
  for (let i = 0; i < n; i++) {
    log20.push("produce " + i);
    yield "v" + i;
  }
}

async function* failing20(): AsyncGenerator<number, void, void> {
  yield 1;
  throw new Error("generator failed");
}

async function main20(): Promise<void> {
  const it = adder20(1);
  let step = await it.next(0);
  const seen: string[] = [];
  let feed = 2;
  while (!step.done) {
    seen.push("" + step.value);
    step = await it.next(feed);
    feed *= 2;
  }
  console.log(seen.join(","), "|", step.value, "|", log20.join(","));
  const after = await it.next(1);
  console.log("after end", after.done === true, log20.length);
  log20.length = 0;

  // Requesting again without waiting for the previous one to finish: requests queue up and each gets its own in order
  const q = plain20(3);
  const p1 = q.next();
  const p2 = q.next();
  const p3 = q.next();
  const p4 = q.next();
  const r4 = await p4;
  const r1 = await p1;
  const r2 = await p2;
  const r3 = await p3;
  const parts: string[] = [];
  for (const r of [r1, r2, r3]) {
    parts.push(r.done ? "done" : r.value);
  }
  console.log(parts.join(","), r4.done, "|", log20.join(","));
  log20.length = 0;

  // return() before it even starts: not a single line of the function body runs
  const never = plain20(2);
  const closed = await never.return();
  const then = await never.next();
  console.log("closed early", closed.done, then.done, log20.length);

  // return() after fetching one: finally runs
  const part = adder20(5);
  const first = await part.next(0);
  console.log("first", first.done ? -1 : first.value);
  const stop = await part.return();
  console.log("stopped", stop.done, log20.join(","));

  const bad = failing20();
  const ok = await bad.next();
  console.log("ok", ok.done ? -1 : ok.value);
  try {
    await bad.next();
    console.log("not here");
  } catch (e) {
    console.log("caught", e instanceof Error ? e.message : "?");
  }
  const dead = await bad.next();
  console.log("dead", dead.done);
}

main20();
