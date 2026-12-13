// once('readable') cycles: each once listener is removed before it runs, which schedules updateReadableListening.
import { Readable } from "node:stream";
const r = new Readable({ read() {} });
let n = 0;
function wait(): void {
  r.once("readable", () => {
    let c: Buffer | null;
    while ((c = r.read()) !== null) console.log("chunk", c.toString());
    if (++n < 3) wait();
  });
}
wait();
r.push("a");
setTimeout(() => r.push("b"), 5);
setTimeout(() => { r.push("c"); r.push(null); }, 10);
r.on("end", () => console.log("end", n));
setTimeout(() => console.log("flowing", r.readableFlowing), 20);
