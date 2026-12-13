// timers/promises: await sleep(ms), setImmediate(), { signal } cancellation (already cancelled before / cancelled while waiting).
import { setTimeout as sleep, setImmediate as tick } from "node:timers/promises";
import { setTimeout as delay } from "timers/promises";

async function main(): Promise<void> {
  const order: string[] = [];
  const t0 = Date.now();
  const a = sleep(30).then(() => { order.push("30"); });
  const b = sleep(10).then(() => { order.push("10"); });
  await tick();
  order.push("tick");
  await Promise.all([a, b]);
  console.log(order.join(" "), Date.now() - t0 >= 25);
  await delay(5);

  const ac = new AbortController();
  ac.abort();
  try {
    await sleep(1000, undefined, { signal: ac.signal });
    console.log("not aborted?");
  } catch (e) {
    const err = e as Error;
    console.log("pre-aborted", err.name, err.message);
  }

  const ac2 = new AbortController();
  const t1 = Date.now();
  setTimeout(() => ac2.abort(), 20);
  await sleep(5000, undefined, { signal: ac2.signal }).catch((e: Error) => { console.log("aborted while waiting", e.name); });
  console.log(Date.now() - t1 < 2000);
  await sleep(10, undefined, { signal: new AbortController().signal });
  console.log("done");
}
main();
