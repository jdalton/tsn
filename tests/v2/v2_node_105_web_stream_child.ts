// A child's stdout read as a web stream: Readable.toWeb(child.stdout), wrapped the way stdio JSON-RPC clients do (a
// pull-based ReadableStream reading another reader, highWaterMark 0, a long-running start() that reads lines and
// enqueues them, pipeThrough a TransformStream / TextDecoderStream, async iteration) — every case must see every line.
import { spawn } from "node:child_process";
import { Readable, Writable } from "node:stream";

const LINES = 'for i in 0 1 2; do printf \'{"id":%s,"ok":true}\\n\' $i; done';
// answers each stdin line with one stdout line (a request / response peer), exits on stdin EOF
const ECHO = 'while IFS= read -r l; do printf \'{"echo":%s}\\n\' "$l"; done';

function child(src: string): any {
  return spawn("/bin/sh", ["-c", src], { stdio: ["pipe", "pipe", "pipe"] });
}
function withTimeout<T>(name: string, p: Promise<T>): Promise<T | string> {
  let t: any;
  return Promise.race([p, new Promise<string>((res) => { t = setTimeout(() => res("HANG " + name), 5000); })]).finally(() => clearTimeout(t));
}

// the bytes of a reader → lines (the line splitter of an NDJSON client, written here from scratch)
function lineSplitter(): { push(b: Uint8Array): string[]; rest(): string } {
  const dec = new TextDecoder();
  let buf = "";
  return {
    push(b: Uint8Array): string[] {
      buf += dec.decode(b, { stream: true });
      const parts = buf.split("\n");
      buf = parts.pop() ?? "";
      return parts.filter((l) => l.trim() !== "");
    },
    rest(): string { return buf; },
  };
}

// a pull source reading another stream's reader (one read per pull)
function relay(input: ReadableStream<any>, hwm?: number): ReadableStream<any> {
  const reader = input.getReader();
  return new ReadableStream({
    async pull(controller) {
      const item = await reader.read();
      if (item.done) controller.close();
      else controller.enqueue(item.value);
    },
    async cancel(reason) { await reader.cancel(reason); },
  }, hwm === undefined ? undefined : { highWaterMark: hwm });
}
// a stream whose start() never returns until the input ends, enqueueing parsed lines meanwhile
function ndjson(input: ReadableStream<Uint8Array>): ReadableStream<any> {
  return new ReadableStream({
    async start(controller) {
      const split = lineSplitter();
      const reader = input.getReader();
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        for (const l of split.push(value)) controller.enqueue(JSON.parse(l));
      }
      reader.releaseLock();
      controller.close();
    },
  });
}
async function collect(s: ReadableStream<any>): Promise<string> {
  const out: string[] = [];
  const r = s.getReader();
  for (;;) {
    const { value, done } = await r.read();
    if (done) break;
    // (byte / text chunks: their boundaries depend on the pipe's timing, only the bytes are compared)
    out.push(typeof value === "string" ? value : value instanceof Uint8Array ? new TextDecoder().decode(value) : JSON.stringify(value) + "|");
  }
  return out.join("").replace(/\n/g, "\\n");
}

const cases: [string, () => Promise<string>][] = [
  ["toWeb read", async () => collect(Readable.toWeb(child(LINES).stdout) as any)],
  ["toWeb relay", async () => collect(relay(Readable.toWeb(child(LINES).stdout) as any))],
  ["toWeb relay hwm0", async () => collect(relay(Readable.toWeb(child(LINES).stdout) as any, 0))],
  ["toWeb ndjson", async () => collect(ndjson(Readable.toWeb(child(LINES).stdout) as any))],
  ["toWeb relay ndjson relay hwm0", async () => collect(relay(ndjson(relay(Readable.toWeb(child(LINES).stdout) as any)), 0))],
  ["toWeb TextDecoderStream", async () => collect((Readable.toWeb(child(LINES).stdout) as any).pipeThrough(new TextDecoderStream()))],
  ["ndjson pipeThrough Transform relay hwm0", async () => collect(relay(ndjson(relay(Readable.toWeb(child(LINES).stdout) as any)).pipeThrough(new TransformStream({
    transform(m, c) { c.enqueue({ seen: m }); },
  })), 0))],
  ["async iteration", async () => {
    const out: string[] = [];
    for await (const m of ndjson(Readable.toWeb(child(LINES).stdout) as any) as any) out.push(JSON.stringify(m));
    return out.join("|");
  }],
  // a request / response peer: write a line with Writable.toWeb(stdin), the reply comes before any next read is pending
  ["request/response", async () => {
    const c = child(ECHO);
    const w = (Writable.toWeb(c.stdin) as WritableStream<Uint8Array>).getWriter();
    const r = relay(ndjson(relay(Readable.toWeb(c.stdout) as any)), 0).getReader();
    const enc = new TextEncoder();
    const got: string[] = [];
    for (let i = 0; i < 3; i++) {
      await w.write(enc.encode(JSON.stringify({ jsonrpc: "2.0", id: i, method: "initialize" }) + "\n"));
      // give the child time to answer before reading (the reply is already buffered when read() is called)
      await new Promise((res) => setTimeout(res, 100));
      const { value } = await r.read();
      got.push(JSON.stringify(value));
    }
    await w.close();
    const end = await r.read();
    got.push("done=" + end.done);
    return got.join("|");
  }],
  // the reader is waiting before the child answers
  ["request/response read first", async () => {
    const c = child(ECHO);
    const w = (Writable.toWeb(c.stdin) as WritableStream<Uint8Array>).getWriter();
    const r = relay(ndjson(relay(Readable.toWeb(c.stdout) as any)), 0).getReader();
    const enc = new TextEncoder();
    const got: string[] = [];
    for (let i = 0; i < 3; i++) {
      const p = r.read();
      await w.write(enc.encode(JSON.stringify({ id: i }) + "\n"));
      got.push(JSON.stringify((await p).value));
    }
    await w.close();
    got.push("done=" + (await r.read()).done);
    return got.join("|");
  }],
  // a chunk pushed by the source while no read is pending, then a read
  ["toWeb late read", async () => {
    const s = Readable.toWeb(child(LINES).stdout) as any;
    await new Promise((res) => setTimeout(res, 300));
    return collect(s);
  }],
  ["toWeb late relay hwm0", async () => {
    const s = relay(ndjson(relay(Readable.toWeb(child(LINES).stdout) as any)), 0);
    await new Promise((res) => setTimeout(res, 300));
    return collect(s);
  }],
  // the bottom of it: a pipe paused before its first data, resumed later
  ["pause, resume later", async () => {
    const c = child(LINES);
    const s = c.stdout;
    let out = "";
    s.pause();
    s.on("data", (d: any) => (out += d));
    const ended = new Promise((res) => s.on("end", res));
    await new Promise((res) => setTimeout(res, 50));
    s.resume();
    await ended;
    return out.replace(/\n/g, "\\n");
  }],
  // the same on a socket pair beyond fd 2
  ["fd 3 pause, resume later", async () => {
    const c = spawn("/bin/sh", ["-c", "printf 'x\\ny\\n' >&3"], { stdio: ["ignore", "ignore", "ignore", "pipe"] });
    const s: any = c.stdio[3];
    let out = "";
    s.pause();
    s.on("data", (d: any) => (out += d));
    const ended = new Promise((res) => s.on("end", res));
    await new Promise((res) => setTimeout(res, 50));
    s.resume();
    await ended;
    return out.replace(/\n/g, "\\n");
  }],
  ["fd 3 toWeb", async () => collect(Readable.toWeb(spawn("/bin/sh", ["-c", "printf 'x\\ny\\n' >&3"], { stdio: ["ignore", "ignore", "ignore", "pipe"] }).stdio[3] as any) as any)],
];

const main = async (): Promise<void> => {
  for (const [name, f] of cases) console.log(name + ":", await withTimeout(name, f()));
};
main();
