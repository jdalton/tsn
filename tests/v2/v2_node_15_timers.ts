// node:timers, node:timers/promises, node:perf_hooks (v2 built-in modules)
import timers, { setTimeout as st, setImmediate as si, clearTimeout as ct } from "node:timers";
import { setTimeout as sleep, setImmediate as tick, scheduler } from "node:timers/promises";
import tp from "node:timers/promises";
import { performance, constants } from "node:perf_hooks";

console.log(typeof timers.setTimeout, typeof timers.promises.setTimeout, timers.setTimeout === st, typeof tp.setImmediate);
const h = st(() => console.log("never"), 5);
ct(h);
// (a 1 ms timeout and an immediate scheduled together run in either order in Node: the timeout is set from the immediate)
si(() => {
  console.log("immediate");
  st(() => console.log("timeout", "x"), 1);
});
async function main(): Promise<void> {
  console.log("slept", await sleep(10, "value"));
  console.log("ticked", await tick(42));
  const t0 = performance.now();
  await scheduler.wait(5);
  await scheduler.yield();
  console.log("elapsed >= 4", performance.now() - t0 >= 4, typeof performance.timeOrigin, constants.NODE_PERFORMANCE_GC_MAJOR);
  try {
    await sleep(1, 1, 5 as unknown as object);
  } catch (e) {
    const err = e as Error & { code?: string };
    console.log(err.name, err.code, err.message);
  }
}
main();
