export {};
// Node's timer lists (lib/internal/timers.js) when the loop was blocked and several timers are overdue. Every order here is
// one Node guarantees on any machine: each step starts in a fresh loop turn (setImmediate) and blocks until all its
// timers are due; the last one to run starts the next step.
function block(ms: number): void {
  const t = Date.now();
  while (Date.now() - t < ms) {}
}
function log(s: string): void {
  console.log(s);
  process.nextTick(() => console.log("  tick after", s));
  queueMicrotask(() => console.log("  microtask after", s));
}
const steps: Array<(next: () => void) => void> = [
  (next) => {
    console.log("1. timers of one duration run together, ahead of another duration's due between them");
    setTimeout(() => log("5 (first)"), 5);
    setTimeout(() => { log("60"); next(); }, 60);
    block(80);
    setTimeout(() => log("5 (second)"), 5);
    block(20);
  },
  (next) => {
    console.log("2. lists by expiry, one list in creation order");
    setTimeout(() => { log("40"); next(); }, 40);
    setTimeout(() => log("10 a"), 10);
    setTimeout(() => log("20"), 20);
    setTimeout(() => log("10 b"), 10.9);
    block(60);
  },
  (next) => {
    console.log("3. a timer made by a timer waits for the next turn, even when it is already due");
    setTimeout(() => {
      log("outer");
      setTimeout(() => { log("inner"); next(); }, 1);
      setImmediate(() => log("immediate"));
      block(10);
    }, 1);
    block(10);
  },
  (next) => {
    console.log("4. intervals, clearTimeout, refresh()");
    let n = 0;
    const iv = setInterval(() => {
      log("interval " + ++n);
      if (n === 3) { clearInterval(iv); next(); }
    }, 5);
    const cleared = setTimeout(() => log("never (cleared)"), 5);
    const moved = setTimeout(() => log("refreshed"), 5);
    setTimeout(() => log("after interval"), 5);
    clearTimeout(cleared);
    cleared.refresh();
    moved.refresh();
    block(30);
  },
  (next) => {
    console.log("5. a timer cleared by an earlier one of its list; a fired timer refreshed");
    let again = 0;
    const b = setTimeout(() => log("never (cleared by a)"), 5);
    clearTimeout(b);
    const a = setTimeout(() => {
      log("a " + ++again);
      clearTimeout(c);
      if (again === 1) a.refresh();
      else next();
    }, 5);
    const c = setTimeout(() => log("never (cleared by a)"), 5);
    block(20);
  },
];
function run(i: number): void {
  if (i < steps.length) setImmediate(() => steps[i](() => run(i + 1)));
  else console.log("done");
}
run(0);
