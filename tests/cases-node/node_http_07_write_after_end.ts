// node:http's res.write() after res.end(): returns false, next tick it fires on res
// ERR_STREAM_WRITE_AFTER_END (no longer sent on the wire). Only compare the return value, error code, error message, and response body.
import { createServer } from "node:http";
import { connect } from "node:net";

async function main(): Promise<void> {
  const server = createServer((req, res) => {
    res.end("hello");
    const r = res.write("more");
    console.log("ret", r);
    res.on("error", (e) => {
      const err = e as NodeJS.ErrnoException;
      console.log("err", err.code, err.message);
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
    let out = "";
    c.on("data", (d) => { out += d.toString(); });
    c.on("close", () => {
      console.log(out.split("\r\n")[0]);
      console.log(out.split("\r\n\r\n")[1]);
      resolve();
    });
    c.on("error", reject);
    c.on("connect", () => {
      c.write("GET / HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n");
    });
  });
  await new Promise<void>((resolve) => server.close(() => resolve()));
}

main();
