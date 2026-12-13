// Testing events: an unhandled "error" event must be thrown; if it carries an Error, throw it itself, otherwise wrap the value into ERR_UNHANDLED_ERROR.
import { EventEmitter } from "node:events";

class Job extends EventEmitter {
  name: string;
  constructor(name: string) {
    super();
    this.name = name;
  }
  fail(reason: string): boolean {
    return this.emit("error", new Error(this.name + ": " + reason));
  }
}

const j = new Job("build");
try {
  j.fail("disk full");
} catch (err) {
  console.log("thrown:", err instanceof Error, (err as Error).message);
}
j.on("error", (err: Error) => console.log("handled:", err.message));
console.log(j.fail("again"));

const e = new EventEmitter();
const values: unknown[] = ["boom", 42, undefined, null, true, "it's", 'say "hi" it\'s', "a\nb\t\\"];
for (const v of values) {
  try {
    e.emit("error", v);
  } catch (err) {
    const x = err as Error;
    console.log(String(err), "|", x.name, "|", x.message);
  }
}
try {
  e.emit("error");
} catch (err) {
  console.log((err as Error).message);
}
// An error thrown in a listener propagates out of emit; later listeners are not called
const t = new EventEmitter();
t.on("go", () => {
  throw new TypeError("listener broke");
});
t.on("go", () => console.log("never"));
try {
  t.emit("go");
} catch (err) {
  console.log(err instanceof TypeError, (err as Error).message);
}
