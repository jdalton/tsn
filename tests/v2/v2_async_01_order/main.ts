export {};
// the order of nextTick, microtasks, timers and immediates in an ES module (Node's event loop). Only orders Node
// itself guarantees: no timer / immediate race from the main module, timers hundreds of ms apart (the tests run in parallel
// on a loaded machine, where Node's own order of closer ones varies; overdue timers: v2_pi_21_node_timer_lists).
console.log("sync start");
setTimeout(() => {
  console.log("timeout 0");
  setTimeout(() => console.log("timeout from timeout"), 0);
  setImmediate(() => {
    console.log("immediate from timeout");
    process.nextTick(() => console.log("tick inside immediate"));
    Promise.resolve().then(() => console.log("micro inside immediate"));
  });
  process.nextTick(() => console.log("tick inside timeout"));
  Promise.resolve().then(() => console.log("micro inside timeout"));
}, 0);
setTimeout(() => console.log("second timeout 0 (same list, creation order)"), 0);
setTimeout(() => console.log("timeout 300"), 300);
setTimeout(() => {   // the last timeout: its interval runs alone
  console.log("timeout 600");
  let n = 0;
  const iv = setInterval(() => {
    n++;
    console.log("interval", n);
    if (n === 3) clearInterval(iv);
  }, 10);
}, 600);
const cancelled = setTimeout(() => console.log("never"), 5);
clearTimeout(cancelled);
process.nextTick(() => console.log("tick 1"));
process.nextTick((a: number, b: string) => console.log("tick 2 with args", a, b), 1, "two");
Promise.resolve().then(() => {
  console.log("micro 1");
  process.nextTick(() => console.log("tick from micro"));
  queueMicrotask(() => console.log("micro from micro"));
});
queueMicrotask(() => console.log("micro 2"));
Promise.reject(new Error("handled")).catch((e: any) => console.log("caught", e.message));
const t0 = Date.now();
while (Date.now() - t0 < 5) {}   // both 0 ms timers are due in the first turn (they may have been made in different milliseconds)
console.log("sync end");
