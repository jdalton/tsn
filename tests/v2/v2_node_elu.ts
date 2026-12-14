// Adapted from Node v24.22.2 test/parallel/test-perf-hooks-eventlooputilization.js
// and lib/internal/perf/event_loop_utilization.js (THIRD_PARTY_NOTICES.md).
import hooks, { performance as perf, eventLoopUtilization } from "node:perf_hooks";
import { eventLoopUtilization as bare } from "perf_hooks";

// Deliberately pass non-snapshots to exercise coercion, getters and exceptions.
const elu: any = eventLoopUtilization;

function check(ok: boolean, what: string): void {
  if (!ok) throw new Error(what);
}

const desc = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(perf), "eventLoopUtilization")!;
check(perf === (globalThis as any).performance && hooks.performance === perf, "global");
check(perf.eventLoopUtilization === bare && hooks.eventLoopUtilization === elu && bare === elu, "alias");
check(desc.value === elu && !desc.enumerable && !!desc.writable && !!desc.configurable, "descriptor");
check(elu.name === "eventLoopUtilization" && elu.length === 2, "signature");

const first = elu();
check(Object.keys(first).join(",") === "idle,active,utilization", "keys");
check(Object.getPrototypeOf(first) === Object.prototype && first !== elu(), "fresh");
check(first.idle === 0 && first.active === 0 && first.utilization === 0, "pre-loop");
check(elu(first).utilization === 0 && elu(null, first).utilization === 0, "pre-loop arguments");

setImmediate(() => {
  const a = { idle: 5, active: 3 };
  const b = { idle: 2, active: 2 };
  const delta = elu.call(null, a, b);
  check(delta.idle === 3 && delta.active === 1 && delta.utilization === 0.25, "delta");
  check(elu(b, a).active === -1 && elu(b, a).idle === -3, "reverse");
  check(Number.isNaN(elu(a, a).utilization) && Number.isNaN(elu({}).active), "NaN");
  check(elu({ idle: -1, active: 1 }, first).utilization === Infinity, "zero total");
  check(elu({ idle: "3", active: true }, first).utilization === 0.25, "coercion");
  check(elu(false, 0).idle === elu().idle, "falsy arguments");
  let reads = "";
  function snapshot(id: string) {
    return {
      get idle() { reads += id + "i"; return 1; },
      get active() { reads += id + "a"; return 2; },
      get utilization() { throw new Error("unexpected read"); },
    };
  }
  elu(snapshot("x"), snapshot("y"));
  check(reads === "xiyixaya", "read order");
  let thrown = false;
  try { elu(null, b); } catch (e) { thrown = e instanceof TypeError; }
  check(thrown, "invalid first snapshot");
  const marker = new Error("getter");
  thrown = false;
  try { elu({ get idle() { throw marker; } }); } catch (e) { thrown = e === marker; }
  check(thrown, "getter error");

  const before = perf.now();
  const start = elu();
  const t = perf.now();
  while (perf.now() - t < 5) {}
  const elapsed = perf.now() - t;
  const busy = elu(start);
  const outer = perf.now() - before;
  // Bracket the ELU interval with monotonic reads, allowing for rounding.
  check(busy.idle === 0 && busy.utilization === 1, "busy");
  check(busy.active >= elapsed - 0.001 && busy.active <= outer + 0.001, "active ms");
  const end = elu();
  check(elu(end, start).active === end.active - start.active, "active delta");
  check(end.idle === start.idle && end.active - start.active >= busy.active, "monotonic");
  // A timer may already be due when the loop polls. Wait for actual idle progress.
  const waiting = perf.now();
  let attempts = 0;
  function afterWait() {
    const elapsedWait = perf.now() - waiting;
    const next = perf.eventLoopUtilization();
    if (next.idle === end.idle && ++attempts < 10) return setTimeout(afterWait, 10);
    check(next.idle > end.idle && next.active >= end.active, "wait");
    check(next.utilization === next.active / (next.idle + next.active), "ratio");
    const span = elu(next, end);
    check(span.idle === next.idle - end.idle && span.active === next.active - end.active, "elapsed");
    check(elu(end).idle === span.idle, "one snapshot");
    check(span.idle + span.active >= elapsedWait - 0.001, "elapsed ms");
    console.log("perf_hooks ELU ok");
  }
  setTimeout(afterWait, 10);
});
