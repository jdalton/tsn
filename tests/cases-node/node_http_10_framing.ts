// node:http request framing ambiguity: Content-Length and Transfer-Encoding both present, duplicate / non-numeric
// Content-Length, a chunk that's not hex or has wrong CRLF, chunked not last, a header line with no colon / space before the colon,
// Node returns 400 for all of them; duplicate single-value headers (host / content-type / authorization / user-agent) keep the first, X-* joined with ", ".
// The server reads the body in all cases (so a chunk error returns 400 while reading the body, rather than 200 first).
import { createServer } from "node:http";
import { connect } from "node:net";

function send(port: number, raw: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const c = connect(port, "127.0.0.1");
    let out = "";
    let done = false;
    const fin = (): void => { if (done) return; done = true; resolve(out); };
    c.on("data", (d) => { out += d.toString(); });
    c.on("close", fin);
    c.on("error", reject);
    c.on("connect", () => { c.write(raw); });
    setTimeout(fin, 800);
  });
}

const BAD = [
  ["cl-te", "GET / HTTP/1.1\r\nHost: x\r\nContent-Length: 3\r\nTransfer-Encoding: chunked\r\nConnection: close\r\n\r\n0\r\n\r\n"],
  ["dup-cl", "GET / HTTP/1.1\r\nHost: x\r\nContent-Length: 3\r\nContent-Length: 5\r\nConnection: close\r\n\r\nabc"],
  ["bad-cl", "GET / HTTP/1.1\r\nHost: x\r\nContent-Length: abc\r\nConnection: close\r\n\r\n"],
  ["chunk-0x10", "GET / HTTP/1.1\r\nHost: x\r\nTransfer-Encoding: chunked\r\nConnection: close\r\n\r\n0x10\r\nAAAA\r\n0\r\n\r\n"],
  ["chunk-1g", "GET / HTTP/1.1\r\nHost: x\r\nTransfer-Encoding: chunked\r\nConnection: close\r\n\r\n1g\r\nA\r\n0\r\n\r\n"],
  ["chunk-crlf", "GET / HTTP/1.1\r\nHost: x\r\nTransfer-Encoding: chunked\r\nConnection: close\r\n\r\n1\r\nAXX\r\n0\r\n\r\n"],
  ["te-not-last", "GET / HTTP/1.1\r\nHost: x\r\nTransfer-Encoding: chunked, gzip\r\nConnection: close\r\n\r\n0\r\n\r\n"],
  ["no-colon", "GET / HTTP/1.1\r\nHost: x\r\nBadHeaderNoColon\r\nConnection: close\r\n\r\n"],
  ["space-colon", "GET / HTTP/1.1\r\nHost: x\r\nX : v\r\nConnection: close\r\n\r\n"],
];

async function main(): Promise<void> {
  const server = createServer((req, res) => {
    let body = "";
    req.on("data", (d) => { body += d.toString(); });
    req.on("end", () => {
      res.end([req.headers["host"], req.headers["content-type"], req.headers["authorization"], req.headers["user-agent"], req.headers["x-a"]].map((x) => String(x)).join("|"));
    });
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const addr = server.address();
  if (addr === null || typeof addr === "string") throw new Error("no address");
  const port = addr.port;

  for (const [label, raw] of BAD) {
    const out = await send(port, raw);
    console.log(label, out.split("\r\n")[0]);
  }
  const good = await send(port, "GET / HTTP/1.1\r\nHost: a\r\nHost: b\r\nContent-Type: text/plain\r\nContent-Type: text/html\r\nAuthorization: a\r\nAuthorization: b\r\nUser-Agent: a\r\nUser-Agent: b\r\nX-A: 1\r\nX-A: 2\r\nConnection: close\r\n\r\n");
  console.log("good", good.split("\r\n\r\n")[1]);
  await new Promise<void>((resolve) => server.close(() => resolve()));
}

main();
