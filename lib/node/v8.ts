// node:v8 (v2 built-in module): Node 24's names. A tsn program has no V8 heap, serializer or profiler: every function says
// not supported, except startupSnapshot.isBuildingSnapshot (0: a tsn program never builds a V8 snapshot) and the heap
// statistics: the numbers of tsn's own heap (process.memoryUsage()) in V8's shape, the whole heap as its old space.
import { memoryUsage } from "./process.ts";
declare function __tsn2_unsupported(what: string): never;

function no(name: string): (...args: unknown[]) => never {
  return (...args: unknown[]): never => __tsn2_unsupported("v8." + name);
}
export const cachedDataVersionTag = no("cachedDataVersionTag");
export const getHeapSnapshot = no("getHeapSnapshot");
const HEAP_LIMIT = 16 * 1024 * 1024 * 1024;   // rt/tsn2_gc.h TSN2_HEAP_RESERVE
export function getHeapStatistics(): Record<string, number> {
  const m = memoryUsage();
  return {
    total_heap_size: m.heapTotal, total_heap_size_executable: 0, total_physical_size: m.heapTotal,
    total_available_size: HEAP_LIMIT - m.heapUsed, used_heap_size: m.heapUsed, heap_size_limit: HEAP_LIMIT,
    malloced_memory: 0, peak_malloced_memory: 0, does_zap_garbage: 0, number_of_native_contexts: 1,
    number_of_detached_contexts: 0, total_global_handles_size: 0, used_global_handles_size: 0, external_memory: m.external,
  };
}
const SPACES = [
  "read_only_space", "new_space", "old_space", "code_space", "shared_space", "trusted_space", "shared_trusted_space",
  "new_large_object_space", "large_object_space", "code_large_object_space", "shared_large_object_space",
  "shared_trusted_large_object_space", "trusted_large_object_space",
];
export function getHeapSpaceStatistics(): Record<string, any>[] {
  const m = memoryUsage();
  return SPACES.map((name) => {
    const old = name === "old_space";
    return {
      space_name: name, space_size: old ? m.heapTotal : 0, space_used_size: old ? m.heapUsed : 0,
      space_available_size: old ? Math.max(0, m.heapTotal - m.heapUsed) : 0, physical_space_size: old ? m.heapTotal : 0,
    };
  });
}
export const getHeapCodeStatistics = no("getHeapCodeStatistics");
export const getCppHeapStatistics = no("getCppHeapStatistics");
// setFlagsFromString (chord's plugin runtime turns off V8's compilation cache): tsn has no V8 and no compilation cache, so
// doing nothing is exactly the effect the caller wants (the same as v1's lib/node/v8.ts)
export function setFlagsFromString(flags: string): void {
  void flags;
}
export class Serializer {
  constructor() {
    __tsn2_unsupported("v8.Serializer");
  }
}
export class Deserializer {
  constructor(buffer: unknown) {
    __tsn2_unsupported("v8.Deserializer");
  }
}
export class DefaultSerializer extends Serializer {}
export class DefaultDeserializer extends Deserializer {}
export const deserialize = no("deserialize");
export const takeCoverage = no("takeCoverage");
export const stopCoverage = no("stopCoverage");
export const serialize = no("serialize");
export const writeHeapSnapshot = no("writeHeapSnapshot");
export const promiseHooks = {
  onInit: no("promiseHooks.onInit"), onSettled: no("promiseHooks.onSettled"), onBefore: no("promiseHooks.onBefore"),
  onAfter: no("promiseHooks.onAfter"), createHook: no("promiseHooks.createHook"),
};
export const queryObjects = no("queryObjects");
// Node returns the element of its snapshot-state Uint8Array: 0 (a tsn program never builds a V8 snapshot)
function isBuildingSnapshot(): number {
  return 0;
}
export const startupSnapshot = {
  addSerializeCallback: no("startupSnapshot.addSerializeCallback"),
  addDeserializeCallback: no("startupSnapshot.addDeserializeCallback"),
  setDeserializeMainFunction: no("startupSnapshot.setDeserializeMainFunction"),
  isBuildingSnapshot: isBuildingSnapshot,
};
export const setHeapSnapshotNearHeapLimit = no("setHeapSnapshotNearHeapLimit");
export class GCProfiler {
  constructor() {
    __tsn2_unsupported("v8.GCProfiler");
  }
}
export const isStringOneByteRepresentation = no("isStringOneByteRepresentation");
export const startCpuProfile = no("startCpuProfile");

export default {
  cachedDataVersionTag, getHeapSnapshot, getHeapStatistics, getHeapSpaceStatistics, getHeapCodeStatistics, getCppHeapStatistics,
  setFlagsFromString, Serializer, Deserializer, DefaultSerializer, DefaultDeserializer, deserialize, takeCoverage, stopCoverage,
  serialize, writeHeapSnapshot, promiseHooks, queryObjects, startupSnapshot, setHeapSnapshotNearHeapLimit, GCProfiler,
  isStringOneByteRepresentation, startCpuProfile,
};
