// node:http client errors: ECONNREFUSED on the request's 'error', a server that closes without answering
// ("socket hang up", ECONNRESET), a malformed response (HPE_* parse error), invalid method / path / protocol thrown
// synchronously, req.destroy() before the response, req.abort().
import * as http from "node:http";
import * as net from "node:net";
import type { AddressInfo } from "node:net";

function rawServer(onConn: (s: net.Socket) => void): Promise<{ server: net.Server; port: number }> {
  return new Promise((resolve) => {
    const server = net.createServer(onConn);
    server.listen(0, "127.0.0.1", () => resolve({ server, port: (server.address() as AddressInfo).port }));
  });
}

async function main(): Promise<void> {
  // 1. refused (bind a port, close it, connect)
  const tmp = await rawServer((s) => s.destroy());
  const deadPort = tmp.port;
  await new Promise<void>((r) => tmp.server.close(() => r()));
  await new Promise<void>((resolve) => {
    const req = http.get({ host: "127.0.0.1", port: deadPort, path: "/" }, () => console.log("unexpected response"));
    req.on("error", (e: NodeJS.ErrnoException) => {
      console.log("1 error", e.code, e.syscall, e.message.replace(String(deadPort), "PORT"));
    });
    req.on("close", () => { console.log("1 close"); resolve(); });
  });

  // 2. hang up: the server reads the request and closes
  const hang = await rawServer((s) => { s.once("data", () => s.end()); });
  await new Promise<void>((resolve) => {
    const req = http.get({ host: "127.0.0.1", port: hang.port, path: "/" }, () => console.log("unexpected response"));
    req.on("error", (e: NodeJS.ErrnoException) => console.log("2 error", e.code, e.message));
    req.on("close", () => { console.log("2 close"); resolve(); });
  });
  hang.server.close();

  // 3. malformed response
  const bad = await rawServer((s) => { s.once("data", () => s.end("HTTP/1.1 abc OK\r\n\r\n")); });
  await new Promise<void>((resolve) => {
    const req = http.get({ host: "127.0.0.1", port: bad.port, path: "/" }, () => console.log("unexpected response"));
    req.on("error", (e: NodeJS.ErrnoException) => console.log("3 error", e.code, e.message));
    req.on("close", () => { console.log("3 close"); resolve(); });
  });
  bad.server.close();

  // 4. synchronous validation errors
  for (const f of [
    () => http.request({ host: "127.0.0.1", port: 1, method: "BAD METHOD" }),
    () => http.request({ host: "127.0.0.1", port: 1, path: "/a b" }),
    () => http.request({ host: "127.0.0.1", port: 1, protocol: "https:" }),
  ]) {
    try {
      f();
      console.log("4 no throw");
    } catch (e) {
      const err = e as NodeJS.ErrnoException;
      console.log("4 throw", err.name, err.code, err.message);
    }
  }

  // 5. destroy before the response: the server never answers
  const silent = await rawServer((s) => { s.on("data", () => {}); });
  await new Promise<void>((resolve) => {
    const req = http.get({ host: "127.0.0.1", port: silent.port, path: "/" }, () => console.log("unexpected response"));
    req.on("error", (e: NodeJS.ErrnoException) => console.log("5 error", e.code, e.message));
    req.on("close", () => { console.log("5 close", req.destroyed); resolve(); });
    setTimeout(() => req.destroy(), 50);
  });

  // 6. abort
  await new Promise<void>((resolve) => {
    const req = http.get({ host: "127.0.0.1", port: silent.port, path: "/" }, () => console.log("unexpected response"));
    req.on("abort", () => console.log("6 abort", req.aborted));
    req.on("error", (e: NodeJS.ErrnoException) => console.log("6 error", e.code, e.message));
    req.on("close", () => { console.log("6 close"); resolve(); });
    setTimeout(() => req.abort(), 50);
  });
  silent.server.close();
}

main();
