// node:net's write() after socket.end(): returns false, next tick it fires on the socket
// ERR_STREAM_WRITE_AFTER_END, bytes are no longer sent on the wire.
import { createServer, connect } from "node:net";

async function main(): Promise<void> {
  const server = createServer((sock) => {
    sock.end("hi");
    const r = sock.write("more");
    console.log("ret", r);
    sock.on("error", (e) => {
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
      console.log(out);
      resolve();
    });
    c.on("error", reject);
  });
  await new Promise<void>((resolve) => server.close(() => resolve()));
}

main();
