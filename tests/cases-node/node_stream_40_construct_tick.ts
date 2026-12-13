// construct() errors delivered through process.nextTick while another stream constructs asynchronously (escape analysis of instance-replaced methods).
import { Writable, Readable } from "node:stream";
const w = new Writable({
  construct: (callback) => {
    console.log("construct called");
    process.nextTick(callback, new Error("test"));
  },
});
w.on("error", (e: Error) => console.log("w async", e.message));
const r = new Readable({
  construct: (cb) => {
    setTimeout(() => {
      cb();
    }, 5);
  },
  read() {
    this.push(null);
  },
});
r.on("end", () => console.log("r end"));
r.resume();
