export {};
// node:stream's web adapters, node -> web: Readable.toWeb (bytes copied off Buffers, objectMode, strategy, end / error /
// cancel -> destroy, an ended stream), Writable.toWeb (backpressure with drain, close -> end, abort -> destroy, a destroyed
// Writable), Duplex.toWeb (a PassThrough as a pair; readableType).
import { Readable, Writable, Duplex, PassThrough } from "node:stream";

const log = (...a: unknown[]) => console.log(...a);
const tick = () => new Promise((r) => setTimeout(r, 5));

// (inside a function: top-level for await is not supported by v2 yet)
async function main(): Promise<void> {
// Readable.toWeb: chunks as Uint8Array, then done
{
  const r = Readable.from([Buffer.from("ab"), Buffer.from("cd")], { objectMode: false });
  const rs = Readable.toWeb(r) as ReadableStream<Uint8Array>;
  const reader = rs.getReader();
  for (;;) {
    const x = await reader.read();
    if (x.done) break;
    log("chunk", x.value.constructor.name, Buffer.isBuffer(x.value), Array.from(x.value));
  }
  log("closed, destroyed:", r.destroyed);
}
// objectMode stream: objects; for await over the web stream
{
  const r = new Readable({ objectMode: true, read() {} });
  const rs = Readable.toWeb(r) as ReadableStream<unknown>;
  r.push({ a: 1 });
  r.push("two");
  r.push(null);
  const got: unknown[] = [];
  for await (const v of rs as unknown as AsyncIterable<unknown>) got.push(v);
  log("objects", JSON.stringify(got));
}
// backpressure: a paused source fills to the strategy's highWaterMark
{
  let reads = 0;
  const r = new Readable({ highWaterMark: 4, read() { reads++; this.push(Buffer.alloc(2)); if (reads === 10) this.push(null); } });
  const rs = Readable.toWeb(r, { strategy: new CountQueuingStrategy({ highWaterMark: 2 }) }) as ReadableStream<Uint8Array>;
  await tick();
  log("reads before consuming", reads, r.isPaused());
  let total = 0;
  for await (const c of rs as unknown as AsyncIterable<Uint8Array>) total += c.length;
  log("total", total, reads);
}
// an error in the source errors the web stream
{
  const r = new Readable({ read() { this.destroy(new Error("node source broke")); } });
  const rs = Readable.toWeb(r) as ReadableStream<Uint8Array>;
  try {
    await rs.getReader().read();
  } catch (e) {
    log("read rejected", (e as Error).message);
  }
}
// cancel destroys the Readable with the reason
{
  const r = new Readable({ read() { this.push(Buffer.alloc(8192)); } }); // (large chunks: the queue fills in 2 pushes)
  r.on("error", (e: Error) => log("node error", e.message));
  r.on("close", () => log("node close", r.destroyed));
  const rs = Readable.toWeb(r) as ReadableStream<Uint8Array>;
  const reader = rs.getReader();
  await reader.read();
  await reader.cancel(new Error("enough"));
  await tick();
}
// an already-ended stream: closed at once (eos's synchronous callback)
{
  const r = new Readable({ read() {} });
  r.push(null);
  r.resume();
  await tick();
  const rs = Readable.toWeb(r) as ReadableStream<Uint8Array>;
  log("ended stream read", JSON.stringify(await rs.getReader().read()));
}
// a premature close is reported as an AbortError
{
  const r = new Readable({ read() {} });
  const rs = Readable.toWeb(r) as ReadableStream<Uint8Array>;
  r.destroy();
  try {
    await rs.getReader().read();
    log("premature: read resolved");
  } catch (e) {
    log("premature", (e as Error).name, (e as { code?: string }).code, ((e as Error).cause as { code?: string })?.code);
  }
}
try {
  Readable.toWeb({} as never);
} catch (e) {
  log("bad", (e as { code?: string }).code, (e as Error).message);
}

// Writable.toWeb: writer.write respects backpressure (ready), close ends the Writable
{
  const order: string[] = [];
  const w = new Writable({
    highWaterMark: 2,
    write(chunk, _e, cb) {
      order.push(`got${chunk.length}`);
      setTimeout(cb, 2);
    },
  });
  w.on("finish", () => order.push("finish"));
  const ws = Writable.toWeb(w) as WritableStream<Uint8Array>;
  const writer = ws.getWriter();
  for (let i = 1; i <= 3; i++) {
    await writer.ready;
    order.push(`desired${writer.desiredSize}`);
    writer.write(new Uint8Array(i));
  }
  await writer.close();
  log("writable toWeb", order.join(" "), w.writableEnded);
}
// abort destroys the Writable; a destroyed Writable gives a closed stream
{
  const w = new Writable({ write(_c, _e, cb) { cb(); } });
  w.on("error", (e: Error) => log("node writable error", e.message));
  w.on("close", () => log("node writable close"));
  const ws = Writable.toWeb(w) as WritableStream<Uint8Array>;
  await ws.getWriter().abort(new Error("abort it"));
  await tick();
  const dead = new Writable({ write(_c, _e, cb) { cb(); } });
  dead.destroy();
  const ws2 = Writable.toWeb(dead) as WritableStream<Uint8Array>;
  try {
    await ws2.getWriter().write(new Uint8Array(1));
  } catch (e) {
    log("write to closed", (e as { code?: string }).code, (e as Error).message);
  }
}
// Duplex.toWeb: a PassThrough as a { readable, writable } pair
{
  const p = new PassThrough();
  const pair = Duplex.toWeb(p) as { readable: ReadableStream<Uint8Array>; writable: WritableStream<Uint8Array> };
  const writer = pair.writable.getWriter();
  writer.write(new TextEncoder().encode("through "));
  writer.write(new TextEncoder().encode("pair"));
  writer.close();
  let text = "";
  for await (const c of pair.readable as unknown as AsyncIterable<Uint8Array>) text += new TextDecoder().decode(c);
  log("duplex pair", JSON.stringify(text), Object.keys(pair));
  // (readableType "bytes": v2's web streams have no BYOB reader yet)
}
}
await main();
