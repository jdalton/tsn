// http keep-alive and pipelining (Node's defaults): several requests on one connection, pipelined requests answered in
// order (a slow first response does not let the second overtake it), Connection: close ends the connection, HTTP/1.0.
import { createServer } from "node:http";
import { connect } from "node:net";

function send(port: number, raw: string, waitMs: number): Promise<string> {
  return new Promise((resolve) => {
    const c = connect(port, "127.0.0.1");
    let out = "";
    let done = false;
    const fin = (): void => { if (done) return; done = true; c.destroy(); resolve(out); };
    c.on("data", (d) => { out += d.toString("latin1"); });
    c.on("close", fin);
    c.on("connect", () => c.write(raw));
    setTimeout(fin, waitMs);
  });
}

function show(o: string): string {
  return o.split("\r\n").filter((l) => !/^(date|keep-alive):/i.test(l)).join("|");
}

async function main(): Promise<void> {
  let conns = 0;
  const server = createServer((req, res) => {
    if (req.url === "/slow") {
      setTimeout(() => res.end("slow"), 50);
      return;
    }
    res.end("r" + req.url);
  });
  server.on("connection", () => conns++);
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
  const port = (server.address() as { port: number }).port;

  console.log("ka", show(await send(port, "GET /a HTTP/1.1\r\nHost: x\r\n\r\nGET /b HTTP/1.1\r\nHost: x\r\n\r\n", 300)));
  console.log("order", show(await send(port, "GET /slow HTTP/1.1\r\nHost: x\r\n\r\nGET /fast HTTP/1.1\r\nHost: x\r\n\r\n", 400)));
  console.log("close", show(await send(port, "GET /c HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\nGET /d HTTP/1.1\r\nHost: x\r\n\r\n", 300)));
  console.log("h10", show(await send(port, "GET /e HTTP/1.0\r\n\r\n", 300)));
  console.log("h10-ka", show(await send(port, "GET /f HTTP/1.0\r\nConnection: keep-alive\r\n\r\n", 300)));
  console.log("connections", conns);
  server.close(() => console.log("closed"));
}
main();
