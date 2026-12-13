// Edge case: timers ordered by expiry time and creation order; clearTimeout; microtasks interleaved between timer callbacks; queueMicrotask.
// Each timer's delay is spread far apart: which of two close-delay timers fires first depends on how many milliseconds have elapsed in Node and is inherently unstable.
const log11: string[] = [];

function main11(): void {
  setTimeout(() => {
    log11.push("t30");
    Promise.resolve().then(() => log11.push("m-after-t30"));
  }, 30);
  setTimeout(() => {
    log11.push("t10");
    queueMicrotask(() => log11.push("qm-in-t10"));
    setTimeout(() => log11.push("t10+60"), 60);
    setTimeout(() => log11.push("t10+40"), 40);
  }, 10);
  const cancelled = setTimeout(() => log11.push("never"), 80);
  setTimeout(() => {
    log11.push("t20");
    clearTimeout(cancelled);
  }, 20);
  const early = setTimeout(() => log11.push("never either"), 0);
  clearTimeout(early);
  clearTimeout(early);
  setTimeout(() => log11.push("t0"), 0);
  setTimeout(() => log11.push("t0 again"), 0);
  queueMicrotask(() => {
    log11.push("qm1");
    queueMicrotask(() => log11.push("qm-nested"));
  });
  Promise.resolve().then(() => log11.push("then1"));
  queueMicrotask(() => log11.push("qm2"));
  log11.push("sync");
  setTimeout(() => console.log(log11.join(" ")), 120);
}

main11();
