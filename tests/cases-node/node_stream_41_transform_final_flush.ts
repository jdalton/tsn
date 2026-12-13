// A Transform given both final and flush: after the user's final, flush still runs (prefinish), then "end cb" / "finish" / "end", in
// Node's order. flush and "end" used to be skipped silently (the program exited 0). From Node's test-stream-transform-final-sync.
import { Transform } from "node:stream";
let state = 0;
const log = (s: string) => console.log(++state, s);
const t = new Transform({
  objectMode: true,
  transform(chunk, _, next) {
    log("transform " + chunk);
    this.push(chunk);
    process.nextTick(next);
  },
  final(done) {
    log("final");
    done();
  },
  flush(done) {
    log("flush part1");
    process.nextTick(() => {
      log("flush part2");
      done();
    });
  },
});
t.on("finish", () => log("finish"));
t.on("end", () => log("end"));
t.on("prefinish", () => log("prefinish event"));
t.on("data", (d) => log("data " + d));
t.write(1);
t.write(4);
t.end(7, () => log("end cb"));
