// No perf_hooks import. Initial jobs precede loopStart, beforeExit may resume the same loop.
const readLoop = performance.eventLoopUtilization;
function beforeLoop() {
  const s = readLoop();
  if (s.idle !== 0 || s.active !== 0 || s.utilization !== 0) throw new Error("started early");
}
beforeLoop();
queueMicrotask(beforeLoop);
process.nextTick(beforeLoop);
process.once("beforeExit", () => {
  // Synchronously waiting on the main thread counts as active time.
  const view = new Int32Array(new SharedArrayBuffer(4));
  const start = readLoop();
  const t = performance.now();
  if (Atomics.wait(view, 0, 0, 5) !== "timed-out") throw new Error("wait");
  const elapsed = performance.now() - t;
  const last = readLoop();
  if (last.active - start.active < elapsed - 0.001 || last.idle !== start.idle) {
    throw new Error("blocking counted as idle");
  }
  setImmediate(() => {
    const delta = globalThis.performance.eventLoopUtilization(last);
    if (delta.idle < 0 || delta.active < 0) throw new Error("loop reset");
    console.log("global ELU ok");
  });
});
