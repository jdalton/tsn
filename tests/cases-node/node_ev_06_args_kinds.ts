// Testing events: events carry various arguments -- number, string, boolean, null, object, array, class instance, Buffer, function; listeners take fewer arguments, optional arguments.
import { EventEmitter } from "node:events";

interface Usage {
  input: number;
  output: number;
}
class Session {
  id: string;
  constructor(id: string) {
    this.id = id;
  }
  label(): string {
    return "session#" + this.id;
  }
}

const e = new EventEmitter();
e.on("exit", (code: number | null, signal: string | null) => {
  console.log("exit", code === null ? "null" : code, signal ?? "none");
});
e.on("usage", (u: Usage) => console.log("usage", u.input + u.output));
e.on("list", (xs: string[], n: number) => console.log("list", xs.join("+"), n));
e.on("session", (s: Session) => console.log(s.label()));
e.on("bytes", (b: Buffer) => console.log("bytes", b.length, b.toString("utf8")));
e.on("opt", (a: string, b?: number) => console.log("opt", a, b === undefined ? "-" : b));
e.on("cb", (done: (s: string) => void) => done("called back"));
e.on("many", (...args: unknown[]) => console.log("many", args.length, args.map((a) => typeof a).join("/")));
e.on("any", (first) => console.log("any", typeof first, String(first)));

e.emit("exit", 0, null);
e.emit("exit", null, "SIGTERM");
const u: Usage = { input: 3, output: 4 };
e.emit("usage", u);
e.emit("list", ["a", "b"], 2);
e.emit("session", new Session("s1"));
e.emit("bytes", Buffer.from("héllo"));
e.emit("opt", "one");
e.emit("opt", "two", 2);
e.emit("cb", (s: string) => console.log("cb:", s));
e.emit("many", 1, "x", true);
e.emit("many");
e.emit("any", 12.5);
e.emit("any", "str");
const rest = [1, 2, 3] as unknown[];
e.emit("many", ...rest);
