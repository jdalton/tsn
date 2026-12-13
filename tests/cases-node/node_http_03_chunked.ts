// node:http reads a chunked request body: start a raw client with node:net to send a chunked request,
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
    res.end("chunked:" + req.method + ":" + body);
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
      c.write("POST /c HTTP/1.1\r\nHost: x\r\nTransfer-Encoding: chunked\r\n\r\n");
      c.write("5\r\nhello\r\n");
      c.write("6\r\n world\r\n");
      c.write("0\r\n\r\n");
      c.end();
    });
  });
  server.closeAllConnections();
  await new Promise<void>((resolve) => server.close(() => resolve()));
}

main();
