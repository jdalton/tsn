// A worker running the same file (new URL(import.meta.url)): workerData, parentPort, postMessage with a transfer list,
// message ordering, 'exit' after the last message, terminate() of a worker kept alive by its port.
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";

interface Job {
  id: number;
  bytes: Uint8Array;
  label: string;
}

function isJob(v: unknown): v is Job {
  if (!v || typeof v !== "object") return false;
  const r = v as Record<string, unknown>;
  return typeof r.id === "number" && r.bytes instanceof Uint8Array && typeof r.label === "string";
}

if (isMainThread) {
  const w = new Worker(new URL(import.meta.url), { workerData: { mode: "sum" } });
  const input = new Uint8Array([1, 2, 3, 4, 250]);
  const events: string[] = [];
  w.on("message", (m: unknown) => {
    const r = m as Record<string, unknown>;
    events.push(`message ${String(r.kind)}`);
    if (r.kind === "sum") console.log("sum", r.id, r.total, r.label, r.mode);
    if (r.kind === "echo") console.log("echo", r.n, r.s, r.b, r.nil, JSON.stringify(r.list));
  });
  w.on("error", (e: Error) => console.log("unexpected error", e.message));
  w.on("exit", (code: number) => {
    events.push(`exit ${code}`);
    console.log(events.join(", "));
    second();
  });
  w.postMessage({ id: 7, bytes: input, label: "five bytes" }, [input.buffer]);
  console.log("after transfer", input.byteLength, input.length);
} else {
  const mode = (workerData as { mode: string }).mode;
  const port = parentPort!;
  port.once("message", (m: unknown) => {
    if (!isJob(m)) throw new Error("bad job");
    let total = 0;
    for (const b of m.bytes) total += b;
    port.postMessage({ kind: "sum", id: m.id, total, label: m.label.toUpperCase(), mode });
    port.postMessage({ kind: "echo", n: 1.5, s: "é ✓", b: true, nil: null, list: [1, "two", false] });
  });
}

// A worker whose port listener keeps it alive: terminate() stops it, exit code 1.
function second(): void {
  if (!isMainThread) return;
  const w = new Worker(new URL(import.meta.url), { workerData: { mode: "stay" } });
  w.on("message", (m: unknown) => {
    console.log("ready", (m as { ready: boolean }).ready);
    w.terminate().then((code) => console.log("terminated", code));
  });
  w.on("exit", (code: number) => console.log("exit event", code));
}

if (!isMainThread && (workerData as { mode: string }).mode === "stay") {
  parentPort!.on("message", () => {});
  parentPort!.postMessage({ ready: true });
}
