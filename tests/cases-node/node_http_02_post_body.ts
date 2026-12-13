// node:http reads a Content-Length request body: start a raw client with node:net to send a POST with Content-Length,
// the server reads the body with for await and echoes it. Only print the status line and response body (both deterministic in both places).
import { createServer } from "node:http";
import { connect } from "node:net";

async function main(): Promise<void> {
  const server = createServer(async (req, res) => {
    let body = "";
    const dec = new TextDecoder();
    for await (const chunk of req) body += dec.decode(chunk, { stream: true });
    body += dec.decode();
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("got:" + req.method + ":" + req.url + ":" + body);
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
    c.on("data", (d) => {
      out += d.toString();
    });
    c.on("close", () => {
      const nl = out.indexOf("\r\n");
      const hdrEnd = out.indexOf("\r\n\r\n");
      console.log(out.slice(0, nl));
      console.log(out.slice(hdrEnd + 4));
      resolve();
    });
    c.on("error", reject);
    c.on("connect", () => {
      const body = "hello body";
      c.write("POST /a?b=1 HTTP/1.1\r\nHost: x\r\nContent-Length: " + body.length + "\r\n\r\n" + body);
      c.end();
    });
  });
  server.closeAllConnections();
  await new Promise<void>((resolve) => server.close(() => resolve()));
}

main();
