// node:net missing events: ready after connect, finish after end(); end() while still connecting: send FIN after connecting.
import { createServer, connect } from "node:net";

async function main(): Promise<void> {
  const server = createServer((sock) => {
    sock.write("hi");
    sock.end();
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const addr = server.address();
  if (addr === null || typeof addr === "string") throw new Error("no address");
  await new Promise<void>((resolve, reject) => {
    const c = connect(addr.port, "127.0.0.1");
    const log: string[] = [];
    c.on("connect", () => log.push("connect"));
    c.on("ready", () => log.push("ready"));
    c.on("data", (d) => log.push("data:" + d.toString()));
    c.on("end", () => log.push("end"));
    c.on("close", () => { log.push("close"); console.log("client", log.join(",")); resolve(); });
    c.on("error", reject);
  });
  await new Promise<void>((resolve) => server.close(() => resolve()));

  const server2 = createServer((sock) => {
    const log: string[] = [];
    sock.on("finish", () => log.push("finish"));
    sock.on("close", () => { log.push("close"); console.log("server2", log.join(",")); });
    sock.end("hi");
  });
  await new Promise<void>((resolve, reject) => {
    server2.once("error", reject);
    server2.listen(0, "127.0.0.1", resolve);
  });
  const addr2 = server2.address();
  if (addr2 === null || typeof addr2 === "string") throw new Error("no address");
  await new Promise<void>((resolve, reject) => {
    const c = connect(addr2.port, "127.0.0.1");
    c.on("data", () => {});
    c.on("close", () => resolve());
    c.on("error", reject);
  });
  await new Promise<void>((resolve) => server2.close(() => resolve()));

  const server3 = createServer((sock) => {
    const log: string[] = [];
    sock.on("data", (d) => log.push("data:" + d.toString()));
    sock.on("end", () => { log.push("end"); console.log("server3", log.join(",")); });
  });
  await new Promise<void>((resolve, reject) => {
    server3.once("error", reject);
    server3.listen(0, "127.0.0.1", resolve);
  });
  const addr3 = server3.address();
  if (addr3 === null || typeof addr3 === "string") throw new Error("no address");
  await new Promise<void>((resolve, reject) => {
    const c = connect(addr3.port, "127.0.0.1");
    const log: string[] = [];
    c.on("connect", () => log.push("connect"));
    c.on("finish", () => log.push("finish"));
    c.on("close", () => { log.push("close"); console.log("client3", log.join(",")); resolve(); });
    c.on("error", reject);
    c.end("hi");
  });
  await new Promise<void>((resolve) => server3.close(() => resolve()));
}

main();
