// node:net's TCP server and client: listen(0, "127.0.0.1") gets the system-assigned port, connect connects back,
// each side sends on its own. The event order on each socket (connection / connect / data / end / close) matches Node,
// recorded as two separate logs (the ordering across sockets is event-loop scheduling, not compared here).
import { connect, createServer } from "node:net";

async function main(): Promise<void> {
  const serverLog: string[] = [];
  const clientLog: string[] = [];
  const server = createServer((c) => {
    serverLog.push("connection");
    c.on("data", (d) => {
      serverLog.push("data:" + d.toString());
      c.write("echo:" + d.toString());
      c.end();
    });
    c.on("end", () => serverLog.push("end"));
    c.on("close", () => serverLog.push("close"));
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const addr = server.address();
  if (addr === null || typeof addr === "string") throw new Error("no address");
  await new Promise<void>((resolve, reject) => {
    const c = connect(addr.port, "127.0.0.1", () => {
      clientLog.push("connect");
      c.write("hi");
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
