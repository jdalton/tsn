// node:net's Unix domain sockets (Linux abstract sockets, the shape of lock.ts): listen(path) + connect(path),
// path starts with \0. The event order on each socket matches Node, recorded as two separate logs.
import { connect, createServer } from "node:net";

async function main(): Promise<void> {
  const serverLog: string[] = [];
  const clientLog: string[] = [];
  const path = "\0tsn-net-test-" + process.pid;
  const server = createServer((c) => {
    serverLog.push("connection");
    c.on("data", (d) => {
      serverLog.push("data:" + d.toString());
      c.write("pong");
      c.end();
    });
    c.on("end", () => serverLog.push("end"));
    c.on("close", () => serverLog.push("close"));
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(path, resolve);
  });
  await new Promise<void>((resolve, reject) => {
    const c = connect(path, () => {
      clientLog.push("connect");
      c.write("ping");
      c.end();
    });
    c.on("data", (d) => clientLog.push("data:" + d.toString()));
    c.on("end", () => clientLog.push("end"));
    c.on("close", () => {
      clientLog.push("close");
      resolve();
    });
    c.on("error", reject);
  });
  await new Promise<void>((resolve) => server.close(() => resolve()));
  console.log("server", serverLog.join(","));
  console.log("client", clientLog.join(","));
}

main();
