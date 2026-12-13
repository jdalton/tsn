type Opts = { body?: unknown };
const rs = new ReadableStream({ start(c) { c.close(); } });
for (const o of [{ body: "x" }, { body: rs }, {}] as Opts[]) {
  console.log(o.body instanceof ReadableStream);
}
console.log(typeof (globalThis as any).ReadableStream);
if ((globalThis as any).ReadableStream) console.log("has RS");
const g = (globalThis as any).AbortSignal;
console.log(typeof g?.any);
