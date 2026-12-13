export {};
// Error.stack: "Name: message" and one "    at …" line per sync frame (rt/tsn2_stack.h); frame lines are not compared
// by the harness, so this prints facts about them
const frames = (s: string | undefined) => (s ?? "").split("\n").filter((l) => l.startsWith("    at "));
const pos = (l: string) => (/:(\d+):(\d+)\)?$/.exec(l) ?? []).slice(1).join(":");

const e = new Error("boom");
console.log(typeof e.stack, e.stack!.split("\n")[0], frames(e.stack).length > 0);
console.log(pos(frames(e.stack)[0]));

let depth = 0;
function rec(n: number): Error {
  if (n === 0) return new Error("deep");
  const r = rec(n - 1);
  depth++;
  return r;
}
const d = rec(3);
const fs = frames(d.stack);
console.log(fs.filter((l) => l.startsWith("    at rec (")).length, depth);
console.log(fs.slice(0, 4).map(pos).join(" "));

class Thing {
  err: Error;
  constructor(public tag: string) {
    this.err = new TypeError("in ctor " + tag);
  }
}
const t = new Thing("a");
console.log(t.err.stack!.split("\n")[0], frames(t.err.stack)[0].startsWith("    at new Thing ("));

// Error.stackTraceLimit is read at construction
Error.stackTraceLimit = 1;
console.log(frames(rec(2).stack).length);
Error.stackTraceLimit = 0;
console.log(JSON.stringify(rec(2).stack));
Error.stackTraceLimit = 10;

// captureStackTrace(o, fn): the frames above fn
function capture(): { stack?: string } {
  const o: { stack?: string } = {};
  Error.captureStackTrace(o, capture);
  return o;
}
function viaCapture(k: number): { stack?: string } {
  const o = capture();
  depth += k;
  return o;
}
const o = viaCapture(1);
console.log(o.stack!.split("\n")[0], frames(o.stack).some((l) => l.includes("capture (")), frames(o.stack)[0]?.startsWith("    at viaCapture ("));
const err2 = new RangeError("r");
Error.captureStackTrace(err2);
console.log(err2.stack!.split("\n")[0], pos(frames(err2.stack)[0]));
// a function that is not on the stack: no frames
const o2: { stack?: string } = {};
Error.captureStackTrace(o2, rec);
console.log(JSON.stringify(o2.stack));

// the header uses name / message as they are at the first read
const late = new Error("first");
late.message = "second";
console.log(late.stack!.split("\n")[0]);
try {
  (null as any).toString();
} catch (x) {
  console.log((x as Error).stack!.split("\n")[0], frames((x as Error).stack).length > 0);
}
