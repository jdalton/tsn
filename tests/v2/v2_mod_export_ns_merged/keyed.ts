export * as KeyedMutex from "./keyed.ts";

export interface KeyedMutex {
  readonly size: () => number;
}

export function createMutex(n: number): KeyedMutex {
  return { size: () => n };
}
