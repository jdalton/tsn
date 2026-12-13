export {};
// node:stream's web adapters, web -> node: Readable.fromWeb (bytes, strings with encoding, objectMode, highWaterMark,
// backpressure, errors, destroy -> cancel), Writable.fromWeb (strings encoded, writev batches, backpressure, abort on
// destroy, close on end, a failing sink), Duplex.fromWeb (a TransformStream pair). Each event is logged with its order.
import { Readable, Writable, Duplex, pipeline } from "node:stream";

const log = (...a: unknown[]) => console.log(...a);
const tick = () => new Promise((r) => setTimeout(r, 5));

// (inside a function: top-level for await is not supported by v2 yet)
async function main(): Promise<void> {
// Readable.fromWeb: bytes, read with 'data' / 'end' / 'close'
{
  const rs = new ReadableStream<Uint8Array>({
    start(c) {
      c.enqueue(new TextEncoder().encode("hello "));
      c.enqueue(new TextEncoder().encode("web"));
      c.close();
    },
  });
  const r = Readable.fromWeb(rs as never);
  log("fromWeb readable", r.readable, r.readableObjectMode, r.readableHighWaterMark);
  const parts: string[] = [];
  r.on("data", (c: Buffer) => parts.push(`${Buffer.isBuffer(c)}:${c.toString()}`));
  r.on("end", () => log("end", parts));
  r.on("close", () => log("close"));
  await tick();
}
// encoding: strings come out
{
  const rs = new ReadableStream<Uint8Array>({ start(c) { c.enqueue(new Uint8Array([0xe2, 0x82])); c.enqueue(new Uint8Array([0xac, 0x41])); c.close(); } });
  const r = Readable.fromWeb(rs as never, { encoding: "utf8" });
  const got: unknown[] = [];
  for await (const c of r) got.push(c);
  log("encoding", JSON.stringify(got));
}
// objectMode with a pull source: highWaterMark bounds how far ahead it pulls
{
  let pulls = 0;
  const rs = new ReadableStream<{ n: number }>({
    pull(c) {
      pulls++;
      if (pulls > 5) c.close();
      else c.enqueue({ n: pulls });
    },
  }, { highWaterMark: 0 });
  const r = Readable.fromWeb(rs as never, { objectMode: true, highWaterMark: 2 });
  await tick();
  log("pulled before reading", pulls, r.readableLength);
  const got: number[] = [];
  for await (const o of r) got.push((o as { n: number }).n);
  log("objects", got, pulls);
}
// an erroring source destroys the Readable with that error
{
  const rs = new ReadableStream({ start(c) { c.enqueue(new Uint8Array([1])); }, pull(c) { c.error(new Error("source broke")); } });
  const r = Readable.fromWeb(rs as never);
  r.on("data", (c: Buffer) => log("data", c.length));
  r.on("error", (e: Error) => log("error", e.message, r.destroyed));
  r.on("close", () => log("close after error"));
  await tick();
}
// destroying the Readable cancels the web stream with the reason
{
  const rs = new ReadableStream({
    pull(c) { c.enqueue(new Uint8Array([7])); },
    cancel(reason) { log("canceled with", (reason as Error)?.message); },
  });
  const r = Readable.fromWeb(rs as never);
  r.once("data", () => r.destroy(new Error("stop")));
  r.on("error", (e: Error) => log("destroy error", e.message));
  await tick();
}
// invalid arguments
for (const bad of [{}, null, "x"]) {
  try {
    Readable.fromWeb(bad as never);
  } catch (e) {
    log("bad", (e as { code?: string }).code, (e as Error).message);
  }
}
try {
  Readable.fromWeb(new ReadableStream() as never, { encoding: "nope" as never });
} catch (e) {
  log("bad encoding", (e as { code?: string }).code, (e as Error).message);
}

// Writable.fromWeb: strings (utf8 and latin1), Buffers; the sink sees Uint8Arrays; end closes the WritableStream
{
  const seen: string[] = [];
  const ws = new WritableStream<Uint8Array>({
    write(chunk) { seen.push(`${chunk.constructor.name}[${Array.from(chunk).join(",")}]`); },
    close() { seen.push("sink closed"); },
  });
  const w = Writable.fromWeb(ws as never);
  w.write("é");
  w.write("é", "latin1");
  w.write(Buffer.from([1, 2]));
  w.end(() => log("ended", seen));
  w.on("finish", () => log("finish"));
  w.on("close", () => log("writable close"));
  await tick();
}
// a slow sink: backpressure and drain; writev batches the buffered writes
{
  const order: string[] = [];
  const ws = new WritableStream<Uint8Array>({
    async write(chunk) {
      order.push(`w${chunk.length}`);
      await tick();
    },
  }, { highWaterMark: 1 });
  const w = Writable.fromWeb(ws as never, { highWaterMark: 4 });
  for (let i = 1; i <= 4; i++) order.push(`write${i}=${w.write(Buffer.alloc(i))}`);
  w.on("drain", () => order.push("drain"));
  await new Promise<void>((r) => w.end(r));
  log("backpressure", order.join(" "));
}
// a failing sink errors the Writable; destroy aborts the WritableStream
{
  const ws = new WritableStream({ write() { throw new Error("sink failed"); } });
  const w = Writable.fromWeb(ws as never);
  w.on("error", (e: Error) => log("writable error", e.message));
  w.write("x", (err) => log("write callback", err?.message));
  await tick();
  const ws2 = new WritableStream({ abort(reason) { log("aborted with", (reason as Error).message); } });
  const w2 = Writable.fromWeb(ws2 as never);
  w2.on("error", () => {});
  w2.destroy(new Error("bye"));
  await tick();
}
// objectMode writes objects through
{
  const objs: unknown[] = [];
  const w = Writable.fromWeb(new WritableStream({ write(o) { objs.push(o); } }) as never, { objectMode: true });
  w.write({ a: 1 });
  w.write("str");
  await new Promise<void>((r) => w.end(r));
  log("object sink", JSON.stringify(objs));
}

// Duplex.fromWeb over a TransformStream, through pipeline
{
  const ts = new TransformStream<Uint8Array, string>({
    transform(chunk, c) { c.enqueue(new TextDecoder().decode(chunk).toUpperCase()); },
  });
  const d = Duplex.fromWeb(ts as never, { encoding: "utf8" });
  const out: string[] = [];
  await new Promise<void>((res, rej) => pipeline(Readable.from(["ab", "cd"]), d, new Writable({ write(c, _e, cb) { out.push(String(c)); cb(); } }), (err) => (err ? rej(err) : res())));
  log("duplex", out);
  try {
    Duplex.fromWeb({ readable: 1 } as never);
  } catch (e) {
    log("bad pair", (e as { code?: string }).code, (e as Error).message);
  }
}
}
await main();
