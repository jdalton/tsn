import { clearTimeout as clearNodeTimeout, setTimeout as scheduleNodeTimeout, setInterval, clearInterval } from "node:timers";
import * as timers from "node:timers";
type Sched = { schedule: (fn: () => void, ms: number) => unknown; cancel: (t: unknown) => void };
const s: Sched = {
  schedule: (fn, ms) => scheduleNodeTimeout(fn, ms),
  cancel: (timer) => clearNodeTimeout(timer as ReturnType<typeof scheduleNodeTimeout>),
};
// (timers hundreds of ms apart: on a loaded machine Node's own order of closer ones varies)
const t = s.schedule(() => console.log("never"), 50);
s.cancel(t);
s.schedule(() => console.log("fired"), 300);
let n = 0;
const iv = setInterval(() => { n++; if (n === 3) { clearInterval(iv); console.log("interval", n); } }, 1);
timers.setTimeout(() => console.log("ns timeout"), 600);
