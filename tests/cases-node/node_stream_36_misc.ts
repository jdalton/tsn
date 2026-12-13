// Mixed Readable / Writable / Transform behaviours (readable event, objectMode, pipe with backpressure, errors, finished, async iteration, flush, cork + writev).
import { Readable, Writable, PassThrough, Transform, finished } from "node:stream";

// 1. readable 事件 + read()
const r1 = new Readable({ read() {} });
r1.push("abc");
r1.push("def");
r1.push(null);
r1.on("readable", () => {
  let chunk: Buffer | null;
  while ((chunk = r1.read()) !== null) console.log("read1", chunk.toString());
});
r1.on("end", () => console.log("r1 end"));

// 2. objectMode
const r2 = new Readable({ objectMode: true, read() {} });
r2.push({ a: 1 });
r2.push(42);
r2.push("s");
r2.push(null);
r2.on("data", (d: unknown) => console.log("obj", typeof d, JSON.stringify(d)));
r2.on("end", () => console.log("r2 end"));

// 3. pipe + 背压
let n = 0;
const src = new Readable({
  highWaterMark: 4,
  read() {
    n++;
    if (n > 5) this.push(null);
    else this.push("x" + n);
  },
});
const seen: string[] = [];
const dst = new Writable({
  highWaterMark: 2,
  write(chunk, enc, cb) {
    seen.push(chunk.toString());
    setTimeout(cb, 1);
  },
});
dst.on("finish", () => console.log("pipe finish", seen.join(",")));
src.pipe(dst);

// 4. 错误
const r4 = new Readable({ read() { this.destroy(new Error("boom")); } });
r4.on("error", (e: Error) => console.log("r4 error", e.message));
r4.on("close", () => console.log("r4 close", r4.destroyed));
r4.resume();

// 5. finished
const pt = new PassThrough();
finished(pt, (err) => console.log("finished pt", err === undefined ? "ok" : String(err)));
pt.end("zzz");
pt.resume();

// 6. write after end
const w6 = new Writable({ write(c, e, cb) { cb(); } });
w6.on("error", (e: Error & { code?: string }) => console.log("w6 error", e.code, e.message));
w6.end();
w6.write("x");

// 7. push after EOF
const r7 = new Readable({ read() {} });
r7.on("error", (e: Error & { code?: string }) => console.log("r7 error", e.code, e.message));
r7.push(null);
r7.push("late");

// 8. async iterator
async function iter(): Promise<void> {
  const r = Readable.from(["a", "b", "c"]);
  const got: string[] = [];
  for await (const c of r) got.push(String(c));
  console.log("iter", got.join(""));
}
iter();

// 9. transform with flush
const t9 = new Transform({
  transform(chunk, enc, cb) { cb(null, chunk.toString().split("").reverse().join("")); },
  flush(cb) { this.push("!"); cb(); },
});
const out9: string[] = [];
t9.on("data", (d: Buffer) => out9.push(d.toString()));
t9.on("end", () => console.log("t9", out9.join("|")));
t9.write("abc");
t9.end("xyz");

// 10. cork/uncork + writev
const w10 = new Writable({
  writev(chunks, cb) { console.log("writev", chunks.length, chunks.map((c) => c.chunk.toString()).join("")); cb(); },
});
w10.cork();
w10.write("1");
w10.write("2");
w10.write("3");
process.nextTick(() => w10.uncork());
