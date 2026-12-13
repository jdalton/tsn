// openai client.ts's retry / body checks: a lib class read off the global object viewed as any, used for truthiness and instanceof
// (`(globalThis as any).ReadableStream && body instanceof (globalThis as any).ReadableStream`), plus a name the runtime lacks.
type Opts = { body?: unknown; __metadata?: Record<string, unknown> };
function readable(o: Opts): boolean {
  return !!((globalThis as any).ReadableStream && o.body instanceof (globalThis as any).ReadableStream);
}
function iterable(o: Opts): boolean {
  return !!(typeof o.body === "object" && o.body !== null && (Symbol.asyncIterator in o.body ||
    (Symbol.iterator in o.body && "next" in o.body && typeof o.body.next === "function")));
}
function streaming(o: Opts): boolean {
  return !!o.__metadata?.["hasStreamingBody"];
}
function deno(): string {
  return (globalThis as any).Deno || "no deno";
}
const stream = new Response("x").body;
const opts: Opts[] = [{ body: "x" }, { body: [1] }, { body: { next() {} } }, { body: null, __metadata: { hasStreamingBody: true } }, { body: stream }];
for (const o of opts) {
  console.log(readable(o), iterable(o), streaming(o));
}
if ((globalThis as any).ReadableStream) console.log("has ReadableStream");
console.log(deno());
function pick(o: Opts): string {
  if ((globalThis as any).ReadableStream && o.body instanceof (globalThis as any).ReadableStream) return "stream";
  return (globalThis as any).EdgeRuntime ? "edge" : "other";
}
console.log(opts.map(pick).join(","));
