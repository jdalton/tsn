// Adapted from Node.js v24.22.2 lib/internal/perf/{event_loop_utilization,performance}.js.
// See THIRD_PARTY_NOTICES.md. Installed at bootstrap so the global works without a perf_hooks import.
declare function __tsn2_loop_active_ms(): number;
declare function __tsn2_loop_idle_ms(): number;

// The default DOM Performance and bundled Node declarations omit the global
// method and module-level alias respectively. Use Node's existing signature.
declare global {
  interface Performance {
    eventLoopUtilization: import("node:perf_hooks").EventLoopUtilityFunction;
  }
}
declare module "perf_hooks" {
  export const eventLoopUtilization: EventLoopUtilityFunction;
}

export function eventLoopUtilization(util1?: any, util2?: any) {
  // Before the loop starts even a two-snapshot call ignores its arguments.
  let active = __tsn2_loop_active_ms();
  if (active < 0) return { idle: 0, active: 0, utilization: 0 };

  let idle = __tsn2_loop_idle_ms();
  if (util2) {
    idle = util1.idle - util2.idle;
    active = util1.active - util2.active;
  } else if (util1) {
    idle -= util1.idle;
    active -= util1.active;
  }
  return { idle, active, utilization: active / (idle + active) };
}

Object.defineProperty(Object.getPrototypeOf(performance), "eventLoopUtilization", {
  value: eventLoopUtilization, writable: true, configurable: true, enumerable: false,
});
