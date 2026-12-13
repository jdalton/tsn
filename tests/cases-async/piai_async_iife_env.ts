// pi's provider adapters (api/mistral-conversations.ts and the others): a sync function creates an event stream, starts an async IIFE that
// captures it, and returns the stream; the IIFE resumes after awaits, long after the function returned. The closure's environment was put
// in the caller's region (the callee of a call counted as "used on the spot"), and a later callback reused that memory: the captured
// stream read back as NULL (segfault in EventStream.push).
class Stream {
  events: string[] = [];
  push(e: string): void { this.events.push(e); }
}

function wait(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function start(label: string): Stream {
  const stream = new Stream();
  const prefix = label + ":";
  (async () => {
    await wait(5);
    stream.push(prefix + "start");
    await wait(5);
    stream.push(prefix + "done");
    console.log(stream.events.join(","));
  })();
  return stream;
}

function churn(n: number): number {
  const xs: { a: number; b: number[]; s: string }[] = [];
  for (let i = 0; i < n; i++) xs.push({ a: i, b: [i, i + 1], s: "x" + i });
  return xs.reduce((t, x) => t + x.b[1], 0);
}

setTimeout(() => { start("one"); }, 0);
setTimeout(() => { console.log("churn", churn(2000)); }, 1);
setTimeout(() => { const s = start("two"); console.log("returned", s.events.length); }, 2);
setTimeout(() => { console.log("churn", churn(3000)); }, 3);
