// A node:http server plus the program's own fetch requesting itself (port 0 on 127.0.0.1): prints the status code,
// the deterministic header items and the response body. Does not print the port number. It runs under cases-net because it uses fetch (linking one more static library).
import { createServer } from "node:http";

async function main(): Promise<void> {
  const server = createServer((req, res) => {
    res.writeHead(200, { "Content-Type": "text/plain", "X-Test": "abc" });
    res.end("hello world");
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const addr = server.address();
  if (addr === null || typeof addr === "string") throw new Error("no address");
  const res = await fetch(`http://127.0.0.1:${addr.port}/path?q=1`);
  console.log("status", res.status);
  console.log("content-type", res.headers.get("content-type"));
  console.log("x-test", res.headers.get("x-test"));
  console.log("body", await res.text());
  server.closeAllConnections();
  await new Promise<void>((resolve) => server.close(() => resolve()));
}

main();
