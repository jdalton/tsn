// node:http bad requests: GARBAGE, non-numeric version, request line without spaces all return 400 (Connection: close), the server keeps going;
// Headers over 16KiB return 431; with a clientError listener the error is handed off instead of auto-responding. Only compare the status line / error code / error message.
import { createServer } from "node:http";
import { connect } from "node:net";

function send(port: number, raw: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const c = connect(port, "127.0.0.1");
    let out = "";
    let done = false;
    const fin = (): void => { if (done) return; done = true; resolve(out); };
    c.on("data", (d) => { out += d.toString(); });
    c.on("close", fin);
    c.on("error", reject);
    c.on("connect", () => { c.write(raw); });
    setTimeout(fin, 500);
  });
}

async function main(): Promise<void> {
  const server = createServer((req, res) => {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("ok");
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const addr = server.address();
  if (addr === null || typeof addr === "string") throw new Error("no address");
  const port = addr.port;

  const bad1 = await send(port, "GARBAGE\r\n\r\n");
  console.log("bad1", bad1.split("\r\n")[0]);
  const bad2 = await send(port, "GET / HTTP/x\r\n\r\n");
  console.log("bad2", bad2.split("\r\n")[0]);
  const bad3 = await send(port, "GETX\r\n\r\n");
  console.log("bad3", bad3.split("\r\n")[0]);
  const big = "GET / HTTP/1.1\r\nHost: x\r\nX: " + "a".repeat(17000) + "\r\n\r\n";
  const bigOut = await send(port, big);
  console.log("big", bigOut.split("\r\n")[0]);
  const ok = await send(port, "GET / HTTP/1.1\r\nHost: x\r\n\r\n");
  console.log("ok", ok.split("\r\n")[0]);
  await new Promise<void>((resolve) => server.close(() => resolve()));

  // clientError listener: the error is handed off, no longer auto-responding 400.
  const server2 = createServer((req, res) => {
    res.writeHead(200, {});
    res.end("ok2");
  });
  server2.on("clientError", (...args: unknown[]) => {
    const e = args[0] as NodeJS.ErrnoException;
    console.log("clientError", e.code, e.message);
    (args[1] as import("node:net").Socket).end("HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n");
  });
  await new Promise<void>((resolve, reject) => {
    server2.once("error", reject);
    server2.listen(0, "127.0.0.1", resolve);
  });
  const addr2 = server2.address();
  if (addr2 === null || typeof addr2 === "string") throw new Error("no address");
  const ce = await send(addr2.port, "GARBAGE\r\n\r\n");
  console.log("ce-out", ce.split("\r\n")[0]);
  await new Promise<void>((resolve) => server2.close(() => resolve()));
}

main();
