// node:net write backpressure: write's return value is based on the 16384 highWaterMark; drain fires only when the buffer drains;
// write with a callback calls it only after this piece is actually written (writableLength is already 0 in the callback).
import { createServer, connect } from "node:net";

async function main(): Promise<void> {
  const server = createServer((sock) => {
    // Connection 1: a large write with a callback, buffer already drained in the callback
    const big = Buffer.alloc(4 * 1024 * 1024, 0x61);
    sock.write(big, () => {
      console.log("cb-buffered", sock.writableLength);
      sock.end();
    });
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const addr = server.address();
  if (addr === null || typeof addr === "string") throw new Error("no address");

  await new Promise<void>((resolve, reject) => {
    const c = connect(addr.port, "127.0.0.1");
    let n = 0;
    c.on("data", (d) => { n += d.length; });
    c.on("close", () => {
      console.log("total1", n);
      resolve();
    });
    c.on("error", reject);
  });

  // Connection 2: drain and return value
  const server2 = createServer((sock) => {
    const big = Buffer.alloc(8 * 1024 * 1024, 0x62);
    sock.on("drain", () => {
      console.log("drain", sock.writableLength);
      sock.end();
    });
    const ret = sock.write(big);
    console.log("ret-false", ret === false);
  });
  await new Promise<void>((resolve, reject) => {
    server2.once("error", reject);
    server2.listen(0, "127.0.0.1", resolve);
  });
  const addr2 = server2.address();
  if (addr2 === null || typeof addr2 === "string") throw new Error("no address");
  await new Promise<void>((resolve, reject) => {
    const c = connect(addr2.port, "127.0.0.1");
    let n = 0;
    c.on("data", (d) => { n += d.length; });
    c.on("close", () => {
      console.log("total2", n);
      resolve();
    });
    c.on("error", reject);
  });

  await new Promise<void>((resolve) => server.close(() => resolve()));
  await new Promise<void>((resolve) => server2.close(() => resolve()));
}

main();
