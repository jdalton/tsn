export {};
// Microtask positions of a fetch body's chunks (pi's provider streams: an SSE body written in one piece by the server,
// read by the SDK while the agent consumes events). The whole response is one socket write, so it arrives in one read;
// each step logs the microtask tick (a self-requeueing counter started when fetch resolves).
import * as net from "node:net";

let tick = 0;
let running = false;
function counter() {
  if (!running) return;
  tick++;
  queueMicrotask(counter);
}
const frames = ["data: one\n\n", "data: two\n\n", "data: three\n\n"];
const server = net.createServer((sock) => {
  sock.once("data", () => {
    let body = "";
    for (const f of frames) body += `${Buffer.byteLength(f).toString(16)}\r\n${f}\r\n`;
    sock.end("HTTP/1.1 200 OK\r\nContent-Type: text/event-stream\r\nTransfer-Encoding: chunked\r\nConnection: close\r\n\r\n" + body + "0\r\n\r\n");
  });
});
await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
const url = `http://127.0.0.1:${(server.address() as net.AddressInfo).port}/`;

async function probe(name: string, f: (res: Response, log: (s: string) => void) => Promise<void>) {
  const res = await fetch(url);
  const out: string[] = [];
  tick = 0;
  running = true;
  queueMicrotask(counter);
  await f(res, (s) => out.push(`${s}@${tick}`));
  running = false;
  console.log(name.padEnd(14), out.join(" "));
}
const dec = new TextDecoder();
await probe("reader", async (res, log) => {
  const r = res.body!.getReader();
  for (;;) {
    const x = await r.read();
    if (x.done) break;
    log(JSON.stringify(dec.decode(x.value)));
  }
  log("done");
});
await probe("for-await", async (res, log) => {
  for await (const c of res.body as unknown as AsyncIterable<Uint8Array>) log(`${c.length}`);
  log("done");
});
await probe("text", async (res, log) => {
  log(JSON.stringify(await res.text()));
});
await probe("decoder", async (res, log) => {
  const r = res.body!.pipeThrough(new TextDecoderStream() as unknown as ReadableWritablePair<string, Uint8Array>).getReader();
  for (;;) {
    const x = await r.read();
    if (x.done) break;
    log(JSON.stringify(x.value));
  }
  log("done");
});
// each read's own reaction (no await in between): undici resolves a read of received bytes two microtasks after the call
await probe("read-then", async (res, log) => {
  const r = res.body!.getReader();
  const step = (): Promise<void> => {
    log("read");
    const p = r.read();
    p.then((x) => log(x.done ? "done" : `got${x.value.length}`));
    return p.then((x) => (x.done ? undefined : step()));
  };
  await step();
});
// chunks that arrived in separate socket reads before the first read come out as one (a Readable's buffer)
const late = net.createServer((sock) => {
  sock.once("data", () => {
    sock.write("HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nTransfer-Encoding: chunked\r\nConnection: close\r\n\r\n");
    let i = 0;
    const t = setInterval(() => {
      if (i < 3) sock.write(`3\r\nab${i++}\r\n`);
      else {
        clearInterval(t);
        sock.end("0\r\n\r\n");
      }
    }, 20);
  });
});
await new Promise<void>((r) => late.listen(0, "127.0.0.1", () => r()));
{
  const res = await fetch(`http://127.0.0.1:${(late.address() as net.AddressInfo).port}/`);
  await new Promise((r) => setTimeout(r, 200));
  const r = res.body!.getReader();
  const parts: string[] = [];
  for (;;) {
    const x = await r.read();
    if (x.done) break;
    parts.push(dec.decode(x.value));
  }
  console.log("late chunks", JSON.stringify(parts));
}
late.close();
server.close();
