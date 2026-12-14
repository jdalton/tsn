// node:perf_hooks shares the global performance object (rt/tsn2_misc.h and internal/performance.ts).
// The performance timeline (mark / measure / entries), observers and histograms say not supported yet.
import { eventLoopUtilization } from "./internal/performance.ts";
export { eventLoopUtilization };
declare function __tsn2_unsupported(what: string): never;

const performance_ = performance;
export { performance_ as performance };

export class PerformanceObserver {
  constructor(_callback: unknown) {
    __tsn2_unsupported("perf_hooks.PerformanceObserver");
  }
}
export function monitorEventLoopDelay(_options?: unknown): never {
  return __tsn2_unsupported("perf_hooks.monitorEventLoopDelay");
}
export function createHistogram(_options?: unknown): never {
  return __tsn2_unsupported("perf_hooks.createHistogram");
}
export const constants = {
  NODE_PERFORMANCE_GC_MAJOR: 4, NODE_PERFORMANCE_GC_MINOR: 1, NODE_PERFORMANCE_GC_INCREMENTAL: 8, NODE_PERFORMANCE_GC_WEAKCB: 16,
  NODE_PERFORMANCE_GC_FLAGS_NO: 0, NODE_PERFORMANCE_GC_FLAGS_CONSTRUCT_RETAINED: 2, NODE_PERFORMANCE_GC_FLAGS_FORCED: 4,
  NODE_PERFORMANCE_GC_FLAGS_SYNCHRONOUS_PHANTOM_PROCESSING: 8, NODE_PERFORMANCE_GC_FLAGS_ALL_AVAILABLE_GARBAGE: 16,
  NODE_PERFORMANCE_GC_FLAGS_ALL_EXTERNAL_MEMORY: 32, NODE_PERFORMANCE_GC_FLAGS_SCHEDULE_IDLE: 64,
};

export default {
  performance: performance_, eventLoopUtilization, PerformanceObserver: PerformanceObserver, monitorEventLoopDelay: monitorEventLoopDelay,
  createHistogram: createHistogram, constants: constants,
};
