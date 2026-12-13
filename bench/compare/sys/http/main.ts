// HTTP hello server (node:http). Port from argv[2] (default 8080). Run under a load generator (wrk).
import { createServer, IncomingMessage, ServerResponse } from "node:http";

const port = Number(process.argv[2] ?? "8080");
const server = createServer((req: IncomingMessage, res: ServerResponse) => {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("Hello, World!");
});
server.listen(port, "127.0.0.1", () => {
  console.log("listening " + port);
});
