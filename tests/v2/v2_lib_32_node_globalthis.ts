export {};
// globals implemented by built-in modules are on the global object too
const g = globalThis as any;
console.log(g.process === process, typeof g.process.env, g.process.platform === process.platform);
console.log(g.URL === URL, g.Buffer === Buffer, g.Uint8Array === Uint8Array, g.TextEncoder === TextEncoder);
console.log(g.AbortController === AbortController, g.Event === Event, typeof g.structuredClone, typeof g.navigator, typeof g.Atomics);
for (const k of ["process", "Buffer", "URL", "TextEncoder", "Uint8Array", "atob", "Event", "AbortSignal", "structuredClone", "navigator", "Navigator", "Atomics"]) {
  const d = Object.getOwnPropertyDescriptor(globalThis, k)!;
  console.log(k, "value" in d ? "data " + d.writable : "accessor " + typeof d.set, d.enumerable, d.configurable);
}
console.log(Object.prototype.toString.call(process), Object.keys(globalThis).includes("Buffer"));
console.log(new g.URL("https://a.b/c?d=1").pathname, g.Buffer.from("hi").toString("hex"), new g.Uint8Array(2).length);
console.log(typeof g.Deno, typeof g.EdgeRuntime);
