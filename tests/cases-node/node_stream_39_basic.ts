// Basic Readable with read(), Writable with write(), Transform subclass.
import { Readable, Writable, Transform, PassThrough } from "node:stream";

const r = new Readable({
  read(size) {
    this.push("hello ");
    this.push("world");
    this.push(null);
  },
});
r.setEncoding("utf8");
r.on("data", (chunk: string) => console.log("data:", chunk));
r.on("end", () => console.log("end"));
r.on("close", () => console.log("close"));

const out: string[] = [];
const w = new Writable({
  write(chunk, encoding, callback) {
    out.push(String(chunk));
    callback();
  },
});
w.on("finish", () => console.log("finish", out.join("|")));
w.write("a");
w.write("b");
w.end("c");

class Upper extends Transform {
  _transform(chunk: any, encoding: BufferEncoding, cb: (e?: Error | null, d?: any) => void): void {
    cb(null, String(chunk).toUpperCase());
  }
}
const t = new Upper();
t.on("data", (d: Buffer) => console.log("upper:", d.toString()));
t.write("abc");
t.end("def");
