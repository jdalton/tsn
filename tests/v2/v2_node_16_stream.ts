// node:stream (v2 built-in module): Readable / Writable / Duplex / Transform / PassThrough, pipe, pipeline, finished
import { Readable, Writable, Transform, PassThrough, Duplex, pipeline, finished } from "node:stream";
import * as sp from "node:stream/promises";
import stream from "node:stream";

const out: string[] = [];
const sink = new Writable({
  write(chunk: Buffer, enc: string, cb: (e?: Error | null) => void) {
    out.push(chunk.toString());
    cb();
  },
});
sink.on("finish", () => console.log("finish", JSON.stringify(out)));

const src = new Readable({ read() {} });
src.push("a");
src.push("b");
src.push(null);
src.pipe(sink);

const upper = new Transform({
  transform(chunk: Buffer, enc: string, cb: (e?: Error | null, d?: unknown) => void) {
    cb(null, chunk.toString().toUpperCase());
  },
});
const got: string[] = [];
upper.on("data", (d: Buffer) => got.push(d.toString()));
upper.on("end", () => console.log("upper", got.join(",")));
upper.write("x");
upper.write("y", () => console.log("y written"));
upper.end("z");

const objs = Readable.from([1, 2, 3]);
const seen: unknown[] = [];
objs.on("data", (v: unknown) => seen.push(v));
objs.on("end", () => console.log("from", JSON.stringify(seen), objs.readableObjectMode));

const pt = new PassThrough();
const collected: string[] = [];
pipeline(Readable.from(["p", "q"]), pt, new Writable({
  write(c: Buffer, e: string, cb: () => void) {
    collected.push(c.toString());
    cb();
  },
}), (err?: Error | null) => console.log("pipeline done", err ?? null, collected.join("")));

const w2 = new Writable({ write(c: unknown, e: string, cb: () => void) { cb(); } });
finished(w2, (err?: Error | null) => console.log("finished", err ?? null));
w2.end("last");

const bad = new Writable({ write(c: unknown, e: string, cb: (e?: Error) => void) { cb(new Error("boom")); } });
bad.on("error", (e: Error) => console.log("error event", e.message, bad.destroyed));
bad.write("1");

const ended = new Writable({ write(c: unknown, e: string, cb: () => void) { cb(); } });
ended.end();
ended.on("error", (e: Error & { code?: string }) => console.log("after end", e.code, e.message));
ended.write("late");

const d = new Duplex({
  read() { this.push("from duplex"); this.push(null); },
  write(c: Buffer, e: string, cb: () => void) { console.log("duplex got", c.toString()); cb(); },
});
d.on("data", (c: Buffer) => console.log("duplex data", c.toString()));
d.end("to duplex");

console.log(typeof stream, stream.Readable === Readable, typeof stream.pipeline, typeof sp.pipeline, sink instanceof stream);
async function main(): Promise<void> {
  const res: string[] = [];
  await sp.pipeline(Readable.from(["m", "n"]), new Writable({
    write(c: Buffer, e: string, cb: () => void) {
      res.push(c.toString());
      cb();
    },
  }));
  console.log("promises.pipeline", res.join(""));
}
main();
