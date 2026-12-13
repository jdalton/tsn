// node:http array headers: Set-Cookie one line per value, Cookie joined with "; ", other array headers one line per value.
// Only compare these three headers (skip Date / Connection).
import { createServer } from "node:http";
import { connect } from "node:net";

async function main(): Promise<void> {
  const server = createServer((req, res) => {
    res.setHeader("X-Multi", ["a", "b"]);
    res.setHeader("Cookie", ["x=1", "y=2"]);
    res.setHeader("Set-Cookie", ["a=1", "b=2"]);
    res.end("ok");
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
      const head = out.slice(0, out.indexOf("\r\n\r\n"));
      for (const line of head.split("\r\n")) {
        if (line.startsWith("X-Multi:") || line.startsWith("Cookie:") || line.startsWith("Set-Cookie:")) {
          console.log(line);
        }
      }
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
