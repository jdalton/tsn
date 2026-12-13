// node:net: a TCP echo over 127.0.0.1 with listen's argument forms, address(), bytes counters, half-close (allowHalfOpen),
// a Unix socket, connection errors (ECONNREFUSED / EADDRINUSE / ENOTFOUND-free paths), server.close / getConnections.
import * as net from "node:net";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

function listen(server: net.Server, ...args: unknown[]): Promise<net.AddressInfo> {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    (server.listen as (...a: unknown[]) => net.Server)(...args, () => resolve(server.address() as net.AddressInfo));
  });
}

async function main(): Promise<void> {
  console.log(net.isIP("10.0.0.1"), net.isIP("::1"), net.isIP("nope"), net.isIPv4("1.2.3.4"), net.isIPv6("1.2.3.4"));
  const log: string[] = [];
  const server = net.createServer({ allowHalfOpen: true }, (c) => {
    log.push("conn " + (c.remoteAddress === "127.0.0.1"));
    let got = "";
    c.setEncoding("utf8");
    c.on("data", (d: string) => (got += d));
    c.on("end", () => {
      log.push("server end " + got.length);
      c.end("echo:" + got.toUpperCase());
    });
  });
  const addr = await listen(server, 0, "127.0.0.1");
  console.log(addr.family, addr.address, addr.port > 0, server.listening);
  const reply = await new Promise<string>((resolve) => {
    const c = net.connect({ port: addr.port, host: "127.0.0.1" }, () => {
      log.push("connect " + (c.remotePort === addr.port));
      c.write("hello ");
      c.write(Buffer.from("world"), () => log.push("write cb"));
      c.end();
    });
    let r = "";
    c.on("data", (d: Buffer) => (r += d.toString()));
    c.on("close", (hadError: boolean) => {
      log.push("client close " + hadError + " " + c.bytesWritten + " " + c.bytesRead);
      resolve(r);
    });
  });
  console.log(reply);
  await new Promise<void>((r) => server.getConnections((err, n) => { console.log("connections", err, typeof n); r(); }));
  await new Promise<void>((r) => server.close(() => r()));
  console.log(log.sort().join(" | "), server.listening);

  // errors: a refused connection, a port in use, close when not running
  const refused = await new Promise<string>((resolve) => {
    const c = net.connect(addr.port, "127.0.0.1");
    c.on("error", (e: NodeJS.ErrnoException) => resolve(`${e.code} ${e.syscall} ${e.message === `connect ECONNREFUSED 127.0.0.1:${addr.port}`}`));
  });
  console.log(refused);
  const a = net.createServer();
  const b = net.createServer();
  const pa = await listen(a, { port: 0, host: "127.0.0.1" });
  const inUse = await listen(b, pa.port, "127.0.0.1").then(() => "listening?", (e: NodeJS.ErrnoException) => `${e.code} ${e.syscall}`);
  console.log(inUse);
  a.close();
  b.close((e?: Error) => console.log("close not running", (e as NodeJS.ErrnoException | undefined)?.code));

  // a Unix socket
  const dir = mkdtempSync(join(tmpdir(), "v2net-"));
  const path = join(dir, "s.sock");
  const us = net.createServer((c) => c.pipe(c));
  await listen(us, path);
  console.log("unix address", us.address() === path);
  const out = await new Promise<string>((resolve) => {
    const c = net.createConnection(path);
    let s = "";
    c.on("data", (d: Buffer) => {
      s += d.toString();
      c.end();
    });
    c.on("close", () => resolve(s));
    c.write("ping");
  });
  console.log("unix", out);
  us.close(() => {
    rmSync(dir, { recursive: true });
    console.log("done");
  });
}
main();
