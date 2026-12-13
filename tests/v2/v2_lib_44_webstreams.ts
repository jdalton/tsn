export {};
// WHATWG streams: ReadableStream / WritableStream / TransformStream, readers, writers, async iteration, tee, pipes, from,
// strategies, encoding streams, error messages
const log = (...a: unknown[]) => console.log(...a);

async function basic() {
  const rs = new ReadableStream({
    start(c) {
      c.enqueue("a");
      c.enqueue("b");
      c.close();
    },
  });
  log(Object.prototype.toString.call(rs), rs.locked, typeof rs.getReader);
  const r = rs.getReader();
  log(rs.locked);
  log(await r.read());
  log(await r.read());
  log(await r.read());
  log(await r.read());
  await r.closed;
  r.releaseLock();
  log(rs.locked);
  try { rs.getReader().releaseLock(); log("reader again ok"); } catch (e) { log("err", (e as Error).message); }
}

async function pullBased() {
  let n = 0;
  const rs = new ReadableStream<number>({
    pull(c) {
      n++;
      if (n > 3) c.close();
      else c.enqueue(n * 10);
    },
  }, { highWaterMark: 0 });
  const got: number[] = [];
  for await (const v of rs) got.push(v);
  log("pulled", got, n);
  const it = new ReadableStream({ start(c) { c.enqueue(7); c.close(); } }).values();
  log(await it.next(), await it.next(), await it.next(), await (it as any).return("r"));
  const it2 = new ReadableStream({ pull(c) { c.enqueue(8); } }).values();
  log(await it2.next(), await (it2 as any).return("r2"), await it2.next());
}

async function errors() {
  const rs = new ReadableStream({ start(c) { c.error(new Error("boom")); } });
  const r = rs.getReader();
  try { await r.read(); } catch (e) { log("read rejected:", (e as Error).message); }
  try { await r.closed; } catch (e) { log("closed rejected:", (e as Error).message); }
  const rs2 = new ReadableStream();
  rs2.getReader();
  try { rs2.getReader(); } catch (e) { log((e as any).code, (e as Error).message, (e as Error).name); }
  const rs3 = new ReadableStream({ start(c) { c.close(); try { c.enqueue(1); } catch (e) { log("enqueue after close:", (e as Error).message); } } });
  log(await rs3.getReader().read());
  try { new ReadableStream({ type: "nope" } as any); } catch (e) { log((e as any).code, (e as Error).message); }
  try { new ReadableStream({}, { highWaterMark: -1 }); } catch (e) { log((e as any).code, (e as Error).message); }
  const rs4 = new ReadableStream();
  const r4 = rs4.getReader();
  const pending = r4.read();
  r4.releaseLock();
  try { await pending; } catch (e) { log("pending:", (e as Error).message); }
  try { await r4.read(); } catch (e) { log("released read:", (e as Error).message); }
}

async function cancel() {
  const rs = new ReadableStream({
    start(c) { c.enqueue(1); },
    cancel(reason) { log("source cancel:", reason); return new Promise((res) => setTimeout(res, 1)); },
  });
  log("cancel ->", await rs.cancel("why"));
  const r = rs.getReader();
  log(await r.read());
  // breaking out of for await cancels
  const rs2 = new ReadableStream({ start(c) { c.enqueue(1); c.enqueue(2); }, cancel(r) { log("cancel on break", r); } });
  for await (const v of rs2) { log("v", v); break; }
  log("locked after break:", rs2.locked);
}

async function backpressure() {
  const sizes: (number | null)[] = [];
  const rs = new ReadableStream({
    start(c) {
      sizes.push(c.desiredSize);
      c.enqueue("x");
      sizes.push(c.desiredSize);
      c.enqueue("yy");
      sizes.push(c.desiredSize);
    },
  }, { highWaterMark: 3, size: (ch: any) => ch.length });
  log("desired", sizes);
  const r = rs.getReader();
  await r.read();
  log("after read", (await r.read()).value);
  const cq = new CountQueuingStrategy({ highWaterMark: 4 });
  const bq = new ByteLengthQueuingStrategy({ highWaterMark: 16 });
  log(cq.highWaterMark, cq.size(0), bq.highWaterMark, bq.size(new Uint8Array(5)));
}

async function writable() {
  const out: string[] = [];
  const ws = new WritableStream<string>({
    start() { out.push("start"); },
    write(chunk) { out.push("write " + chunk); return new Promise((res) => setTimeout(res, 1)); },
    close() { out.push("close"); },
    abort(r) { out.push("abort " + r); },
  }, { highWaterMark: 2 });
  const w = ws.getWriter();
  log("desired", w.desiredSize, ws.locked);
  const p1 = w.write("a");
  const p2 = w.write("b");
  log("desired2", w.desiredSize);
  await p1;
  await p2;
  await w.ready;
  await w.close();
  log(out);
  try { await w.write("c"); } catch (e) { log("write after close:", (e as Error).message); }
  w.releaseLock();
  const ws2 = new WritableStream({ write() { throw new Error("sink fail"); } });
  const w2 = ws2.getWriter();
  try { await w2.write(1); } catch (e) { log("write rejected:", (e as Error).message); }
  try { await w2.closed; } catch (e) { log("closed:", (e as Error).message); }
  const ws3 = new WritableStream({ abort(r) { log("abort sink", r); } });
  await ws3.abort("stop");
  log("aborted");
  const ws4 = new WritableStream({ start(c) { log("signal", c.signal.aborted); } });
  const w4 = ws4.getWriter();
  await w4.abort("x");
}

async function transform() {
  const upper = new TransformStream<string, string>({
    transform(chunk, c) { c.enqueue(chunk.toUpperCase()); },
    flush(c) { c.enqueue("!"); },
  });
  const src = (ReadableStream as any).from(["ab", "cd"]);
  const res: string[] = [];
  for await (const v of src.pipeThrough(upper)) res.push(v);
  log("transformed", res);
  const id = new TransformStream();
  const w = id.writable.getWriter();
  w.write(1);
  w.write(2);
  w.close();
  const r = id.readable.getReader();
  log(await r.read(), await r.read(), await r.read());
}

async function pipes() {
  const got: unknown[] = [];
  const src = new ReadableStream({ start(c) { c.enqueue(1); c.enqueue(2); c.enqueue(3); c.close(); } });
  const dst = new WritableStream({ write(ch) { got.push(ch); }, close() { got.push("closed"); } });
  await src.pipeTo(dst);
  log("piped", got, src.locked, dst.locked);
  const bad = new ReadableStream({ start(c) { c.enqueue(1); c.error(new Error("src err")); } });
  const dst2 = new WritableStream({ abort(r) { log("dest aborted:", (r as Error).message); } });
  try { await bad.pipeTo(dst2); } catch (e) { log("pipe rejected:", (e as Error).message); }
  const ac = new AbortController();
  const slow = new ReadableStream({ pull(c) { return new Promise((res) => setTimeout(() => { try { c.enqueue("t"); } catch { log("late enqueue refused"); } res(undefined); }, 5)); } });
  const sink: string[] = [];
  setTimeout(() => ac.abort(), 30);
  try { await slow.pipeTo(new WritableStream({ write(ch) { sink.push(ch); } }), { signal: ac.signal }); } catch (e) { log("abort:", (e as Error).name, sink.length > 0); }
}

async function teeAndFrom() {
  const [a, b] = (ReadableStream as any).from((async function* () { yield 1; yield 2; })()).tee();
  const ra: unknown[] = [];
  const rb: unknown[] = [];
  for await (const v of a) ra.push(v);
  for await (const v of b) rb.push(v);
  log("tee", ra, rb);
  try { (ReadableStream as any).from(5 as any); } catch (e) { log("from:", (e as any).code); }
}

async function bytes() {
  const rs = new ReadableStream({
    type: "bytes",
    start(c) {
      c.enqueue(new Uint8Array([1, 2, 3]));
      log("byob", (c as any).byobRequest);
      c.close();
    },
  });
  const r = rs.getReader();
  const x = await r.read();
  log(x.value instanceof Uint8Array, x.value, (await r.read()).done);
}

async function encoding() {
  const te = new TextEncoderStream();
  const td = new TextDecoderStream();
  log(te.encoding, td.encoding, td.fatal, td.ignoreBOM);
  const out: string[] = [];
  await (ReadableStream as any).from(["héllo", " wörld", "\ud83d", "\ude00"]).pipeThrough(te).pipeThrough(td)
    .pipeTo(new WritableStream({ write(s) { out.push(s); } }));
  log(out.join("|"));
  const dec = new TextDecoderStream();
  const w = dec.writable.getWriter();
  w.write(new Uint8Array([0xe2, 0x82]));
  w.write(new Uint8Array([0xac]));
  w.close();
  const parts: string[] = [];
  for await (const s of dec.readable) parts.push(s);
  log(parts);
}

async function main() {
  await basic();
  await pullBased();
  await errors();
  await cancel();
  await backpressure();
  await writable();
  await transform();
  await pipes();
  await teeAndFrom();
  await bytes();
  await encoding();
  log(typeof ReadableStream, typeof globalThis.WritableStream, typeof TransformStreamDefaultController);
}
main();
