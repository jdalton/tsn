// worker_threads edge cases: process.exit in a worker (messages posted before it still arrive, then 'exit' with that code),
// an unhandled rejection in a worker ('error' with the reason), terminate() after the worker has exited, postMessage after
// exit, typed arrays / DataView / shared references / cycles through structured clone, workerData null in the main thread.
import { Worker, isMainThread, parentPort, threadId, workerData } from "node:worker_threads";

type Mode = { mode: string };

function run(mode: string, onMessage: (m: unknown) => void): Promise<number> {
  return new Promise<number>((resolve) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { mode } });
    w.on("message", onMessage);
    w.on("error", (e: Error) => console.log(mode, "error:", e.name, e.message, e instanceof RangeError));
    const id = w.threadId;
    w.on("exit", (code: number) => {
      console.log(mode, "exit", code, id > 0, w.threadId, w.threadName);
      w.postMessage("ignored after exit");
      w.terminate().then((c) => {
        console.log(mode, "terminate after exit:", c);
        resolve(code);
      });
    });
  });
}

async function main(): Promise<void> {
  console.log("main thread", threadId, workerData);
  await run("exit7", (m) => console.log("exit7 message", (m as { n: number }).n));
  await run("reject", () => {});
  await run("clone", (m) => {
    const r = m as Record<string, unknown>;
    const f = r.f64 as Float64Array;
    const i = r.i16 as Int16Array;
    const dv = r.dv as DataView;
    console.log("f64", f.length, f[0], f[1], f.byteOffset, f.buffer.byteLength);
    console.log("i16", i.length, i[0], i[1], i.byteOffset, i.buffer.byteLength, i.buffer === (r.whole as Uint8Array).buffer);
    console.log("dv", dv.byteLength, dv.getUint16(0), dv.getUint16(0, true));
    console.log("shared", r.a === r.b, (r.a as { v: number }).v);
    const c = r.cyc as Record<string, unknown>;
    console.log("cycle", c.self === c, c.name);
    console.log("buf", (r.buf as Uint8Array).length, (r.buf as Uint8Array)[2], r.buf instanceof Uint8Array);
  });
}

if (isMainThread) {
  void main();
} else {
  const mode = (workerData as Mode).mode;
  const port = parentPort!;
  if (mode === "exit7") {
    port.postMessage({ n: 1 });
    port.postMessage({ n: 2 });
    process.exit(7);
  } else if (mode === "reject") {
    void Promise.reject(new RangeError("rejected in worker"));
  } else if (mode === "clone") {
    const whole = new Uint8Array([1, 0, 2, 0, 3, 0, 4, 0]);
    const shared = { v: 42 };
    const cyc: Record<string, unknown> = { name: "loop" };
    cyc.self = cyc;
    port.postMessage({
      f64: new Float64Array([1.5, -2.25]),
      i16: new Int16Array(whole.buffer, 2, 2),
      whole,
      dv: new DataView(new Uint8Array([1, 2, 3]).buffer),
      a: shared,
      b: shared,
      cyc,
      buf: Buffer.from([7, 8, 9]),
    });
  }
}
