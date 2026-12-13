// The peer closes its write side (FIN) before the request headers finish: Node's parser.finish() reports HPE_INVALID_EOF_STATE,
// without a clientError listener, return 400 and destroy the socket; an empty connection just closes. All server connections must be closed (server.close can callback).
import { createServer } from "node:http";
import { connect } from "node:net";

function send(port: number, raw: string): Promise<string> {
  return new Promise((resolve) => {
    const c = connect(port, "127.0.0.1");
    let out = "";
    c.on("data", (d) => { out += d.toString(); });
    c.on("close", () => resolve(out));
    c.on("connect", () => { c.end(raw); });
  });
}

async function main(): Promise<void> {
  const server = createServer((req, res) => { res.end("ok"); });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
  const port = (server.address() as { port: number }).port;
  for (const raw of ["", "GET / HTTP/1.1\r\nHost: x\r\n", "POST / HTTP/1.1\r\nHost: x\r\nContent-Length: 10\r\n\r\nabc", "GET / HTTP/1.1\nHost: x\n\n"]) {
    const out = await send(port, raw);
    console.log(JSON.stringify(raw), "->", JSON.stringify(out.split("\r\n")[0]));
  }
  server.on("clientError", (...args: unknown[]) => {
    const err = args[0] as NodeJS.ErrnoException;
    console.log("clientError", err.code, err.message);
    (args[1] as import("node:net").Socket).destroy();
  });
  console.log(JSON.stringify(await send(port, "GET / HTTP/1.1\r\nHost: x\r\n")));
  server.close(() => console.log("closed"));
}
main();
