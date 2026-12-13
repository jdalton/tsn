import * as zlib from "node:zlib";
type Clock = { setTimeout: (cb: () => void, ms: number) => unknown; clearTimeout: (h: unknown) => void; now: () => number };
const clock: Clock = {
  setTimeout: globalThis.setTimeout.bind(globalThis) as Clock["setTimeout"],
  clearTimeout: globalThis.clearTimeout.bind(globalThis) as Clock["clearTimeout"],
  now: Date.now,
};
const h = clock.setTimeout(() => console.log("not run"), 5);
clock.clearTimeout(h);
console.log(typeof clock.now(), clock.setTimeout.name, clock.setTimeout.length);
class Runtime {
  id = "pi";
  installPlan(v: string) {
    return `${this.id}:${v}`;
  }
}
const r = new Runtime();
const plan = r.installPlan.bind(r);
console.log(plan("1"), plan.name, typeof (globalThis as Record<string, unknown>).fetch, "structuredClone" in globalThis);
const decompress = typeof zlib.zstdDecompress === "function" ? "zstd" : "none";
console.log(decompress === "zstd" || decompress === "none", typeof (globalThis as { Bun?: unknown }).Bun);
