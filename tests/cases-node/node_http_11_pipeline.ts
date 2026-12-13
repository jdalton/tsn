// node:http pipelining: the server sets Connection: close on every response, so bytes after the first request are no longer parsed,
// the second request (arriving together in one packet, or late) is ignored; only the first response.
import { createServer } from "node:http";
import { connect } from "node:net";

async function main(): Promise<void> {
  const server = createServer((req, res) => {
    req.resume();
    req.on("end", () => {
      res.setHeader("Connection", "close");
      res.end("resp:" + req.url);
    });
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const addr = server.address();
  if (addr === null || typeof addr === "string") throw new Error("no address");
  const port = addr.port;

  // Two requests in one packet
  await new Promise<void>((resolve, reject) => {
    const c = connect(port, "127.0.0.1");
    let out = "";
    c.on("data", (d) => { out += d.toString(); });
    c.on("close", () => {
      console.log("same", out.split("\r\n\r\n")[1]);
      resolve();
    });
    c.on("error", reject);
    c.on("connect", () => {
      c.write("GET /1 HTTP/1.1\r\nHost: x\r\n\r\nGET /2 HTTP/1.1\r\nHost: x\r\n\r\n");
    });
  });

  // The second request arrives late
  await new Promise<void>((resolve, reject) => {
    const c = connect(port, "127.0.0.1");
    let out = "";
    c.on("data", (d) => { out += d.toString(); });
    c.on("close", () => {
      console.log("late", out.split("\r\n\r\n")[1]);
      resolve();
    });
    c.on("error", reject);
    c.on("connect", () => {
      c.write("GET /a HTTP/1.1\r\nHost: x\r\n\r\n");
      setTimeout(() => { c.write("GET /b HTTP/1.1\r\nHost: x\r\n\r\n"); }, 80);
    });
  });

  await new Promise<void>((resolve) => server.close(() => resolve()));
}

main();
