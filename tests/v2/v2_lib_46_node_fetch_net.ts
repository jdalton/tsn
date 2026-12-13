export {};
// fetch against a local HTTP server written on node:net: JSON, request bodies and headers, redirects, a streamed (SSE)
// body read chunk by chunk while the server is still sending, abort mid-body, connection refused
import * as net from "node:net";

const log = (...a: unknown[]) => console.log(...a);
let got1 = false;

function respond(sock: net.Socket, status: string, headers: Record<string, string>, body: string): void {
  let h = `HTTP/1.1 ${status}\r\nConnection: close\r\n`;
  for (const k of Object.keys(headers)) h += `${k}: ${headers[k]}\r\n`;
  h += `Content-Length: ${Buffer.byteLength(body)}\r\n\r\n`;
  sock.end(h + body);
}

const server = net.createServer((sock) => {
  let buf = "";
  sock.on("data", (d) => {
    buf += d.toString("latin1");
    const end = buf.indexOf("\r\n\r\n");
    if (end < 0) return;
    const lines = buf.slice(0, end).split("\r\n");
    const [method, path] = lines[0].split(" ");
    const hdrs: Record<string, string> = {};
    for (const l of lines.slice(1)) {
      const c = l.indexOf(":");
      hdrs[l.slice(0, c).toLowerCase()] = l.slice(c + 1).trim();
    }
    const len = Number(hdrs["content-length"] || "0");
    if (buf.length - end - 4 < len) return;
    const body = Buffer.from(buf.slice(end + 4, end + 4 + len), "latin1").toString("utf8");
    buf = "";
    if (path === "/json") respond(sock, "200 OK", { "Content-Type": "application/json", "X-Multi": "a" }, JSON.stringify({ hello: "wörld", n: [1, 2] }));
    else if (path === "/echo") respond(sock, "201 Created", { "Content-Type": "text/plain" }, `${method} ${hdrs["content-type"]} ${hdrs["x-custom"]} [${body}]`);
    else if (path === "/r") respond(sock, "302 Found", { Location: "/json" }, "");
    else if (path === "/missing") respond(sock, "404 Not Found", {}, "nope");
    else if (path === "/sse") {
      sock.write("HTTP/1.1 200 OK\r\nContent-Type: text/event-stream\r\nTransfer-Encoding: chunked\r\nConnection: close\r\n\r\n");
      const ev = (s: string) => sock.write(`${Buffer.byteLength(s).toString(16)}\r\n${s}\r\n`);
      ev("data: one\n\n");
      // the next event only after the client has seen the first: the body must arrive as a stream
      const t = setInterval(() => {
        if (!got1) return;
        clearInterval(t);
        ev("data: two\n\n");
        setTimeout(() => {
          ev("data: thrée\n\n");
          sock.end("0\r\n\r\n");
        }, 10);
      }, 5);
    } else if (path === "/hang") {
      sock.write("HTTP/1.1 200 OK\r\nTransfer-Encoding: chunked\r\nConnection: close\r\n\r\n5\r\nfirst\r\n");
      sock.on("error", () => {});
    } else respond(sock, "500 Oops", {}, "");
  });
});

async function main(port: number) {
  const base = `http://127.0.0.1:${port}`;
  const r = await fetch(base + "/json");
  log(r.status, r.statusText, r.ok, r.type, r.redirected, r.url === base + "/json", r.headers.get("content-type"), r.headers.get("x-multi"));
  log(await r.json(), r.bodyUsed);

  const e = await fetch(base + "/echo", { method: "POST", body: "pay lóad", headers: { "X-Custom": "c1" } });
  log(e.status, await e.text());
  const e2 = await fetch(new Request(base + "/echo", { method: "PUT", body: new URLSearchParams({ a: "1" }) }));
  log(await e2.text());
  const e3 = await fetch(base + "/echo", { method: "POST", body: new Uint8Array([104, 105]) });
  log(await e3.text());

  const rd = await fetch(base + "/r");
  log(rd.status, rd.redirected, rd.url === base + "/json", (await rd.json()).hello);
  const man = await fetch(base + "/r", { redirect: "manual" });
  log(man.status, man.headers.get("location"), man.redirected);
  try { await fetch(base + "/r", { redirect: "error" }); } catch (err) { log((err as Error).name, (err as Error).message); }

  const m = await fetch(base + "/missing");
  log(m.status, m.ok, await m.text());
  const head = await fetch(base + "/json", { method: "HEAD" });
  log(head.status, head.body);

  // SSE: read events as they come
  const sse = await fetch(base + "/sse");
  const reader = sse.body!.getReader();
  const dec = new TextDecoder();
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    text += dec.decode(value, { stream: true });
    let i: number;
    while ((i = text.indexOf("\n\n")) >= 0) {
      log("event:", text.slice(0, i));
      text = text.slice(i + 2);
      got1 = true;
    }
  }
  log("sse done");

  // abort mid-body
  const ac = new AbortController();
  const h = await fetch(base + "/hang", { signal: ac.signal });
  const hr = h.body!.getReader();
  log("first", dec.decode((await hr.read()).value));
  setTimeout(() => ac.abort(), 10);
  try { await hr.read(); } catch (err) { log("aborted:", (err as Error).name, (err as Error).message); }

  // abort before the head
  const ac2 = new AbortController();
  const p = fetch(base + "/json", { signal: ac2.signal });
  ac2.abort(new Error("mine"));
  try { await p; } catch (err) { log("rejected:", (err as Error).message); }

  server.close();
  try { await fetch(base + "/json"); } catch (err) { log((err as Error).name, (err as Error).message, ((err as any).cause as any).code); }
}

server.listen(0, "127.0.0.1", () => {
  const port = (server.address() as net.AddressInfo).port;
  main(port).catch((e) => log("FAILED", e));
});
