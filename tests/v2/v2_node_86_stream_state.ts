// stream.isReadable / isErrored / isDisturbed of node streams, web streams and other objects.
import * as stream from "node:stream";
import { isErrored, isReadable, Readable, Writable } from "node:stream";
const isDisturbed = (stream as any).isDisturbed;   // (not in @types/node)
const show = (what: string, s: any) => console.log(what, isReadable(s), isErrored(s), isDisturbed(s));
async function main() {
  let ctl: any;
  const web = new ReadableStream({ start(c) { ctl = c; c.enqueue(1); } });
  show("web", web);
  const r = web.getReader();
  await r.read();
  show("web read", web);
  ctl.error(new Error("x"));
  show("web errored", web);
  const done = new ReadableStream({ start(c) { c.close(); } });
  show("web closed", done);
  const n = Readable.from(["a", "b"]);
  show("readable", n);
  for await (const x of n) console.log(x);
  show("readable done", n);
  const bad = new Readable({ read() {} });
  bad.on("error", () => {});
  bad.destroy(new Error("y"));
  show("destroyed", bad);
  await new Promise((f) => setImmediate(f));
  show("destroyed later", bad);
  show("writable", new Writable({ write() {} }));
  for (const o of [undefined, null, {}, { readable: true }, { readable: true, pipe() {}, on() {} }, { readableDidRead: true, _readableState: { errored: new Error("z") } }]) show("object", o as any);
  // finished() of web streams
  const ends = (what: string, s: any, o?: any) => new Promise<void>((f) => stream.finished(s, o ?? {}, (...a: any[]) => { console.log("finished", what, a.length, a[0]?.name, a[0]?.message, a[0]?.cause); f(); }));
  await ends("closed", done as any);
  await ends("errored", web as any);
  const live = new ReadableStream({ start(c) { c.enqueue(1); setTimeout(() => c.close(), 5); } });
  const p = ends("live", live);
  for await (const x of live as any) console.log("live", x);
  await p;
  const w = new WritableStream({ write() {} });
  const q = ends("writable", w);
  const wr = w.getWriter();
  await wr.write(1);
  await wr.close();
  await q;
  const ac = new AbortController();
  const never = ends("aborted", new ReadableStream(), { signal: ac.signal });
  ac.abort(new Error("stop"));
  await never;
  await ends("aborted before", new ReadableStream(), { signal: AbortSignal.abort("why") });
  try { stream.finished({} as any, () => {}); } catch (e: any) { console.log(e.message); }
}
main();
