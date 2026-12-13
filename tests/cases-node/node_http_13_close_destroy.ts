// node:http's req / res close events (req before res when the connection closes), and req.destroy() destroying the socket.
import { createServer } from "node:http";
import { connect } from "node:net";

async function main(): Promise<void> {
  const log: string[] = [];
  const server = createServer((req, res) => {
    req.on("close", () => log.push("req-close"));
    res.on("close", () => log.push("res-close"));
    if (req.url === "/destroy") {
      req.destroy();
      return;
    }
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
      setTimeout(() => {
        console.log("normal-body", out.split("\r\n\r\n")[1]);
        console.log("normal-close", log.join(","));
        resolve();
      }, 20);
    });
    c.on("error", reject);
    c.on("connect", () => {
      c.write("GET /ok HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n");
    });
  });

  await new Promise<void>((resolve, reject) => {
    const c = connect(addr.port, "127.0.0.1");
    let got = 0;
    c.on("data", () => { got++; });
    c.on("close", () => {
      console.log("destroy-got-data", got > 0);
      resolve();
    });
    c.on("error", reject);
    c.on("connect", () => {
      c.write("GET /destroy HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n");
    });
  });

  await new Promise<void>((resolve) => server.close(() => resolve()));
}

main();
