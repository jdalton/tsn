// node:http large response: the 4MiB body must be fully written to the peer (the old implementation destroyed as soon as finish entered a microtask, dropping the not-yet-written
// buffer, receiving only ~3.3MiB). Here use Content-Length for a fixed length; the client counts the body's bytes and prints the first 16 bytes.
import { createServer } from "node:http";
import { connect } from "node:net";

async function main(): Promise<void> {
  const server = createServer((req, res) => {
    const body = Buffer.alloc(4 * 1024 * 1024, 0x61); // 4 MiB of 'a'
    res.setHeader("Content-Length", String(body.length));
    res.end(body);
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
      const hdrEnd = out.indexOf("\r\n\r\n");
      console.log("bodyLen", out.length - hdrEnd - 4);
      console.log("head", out.slice(hdrEnd + 4, hdrEnd + 4 + 16));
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
