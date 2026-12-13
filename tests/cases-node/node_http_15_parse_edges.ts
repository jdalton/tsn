// node:http request-parsing boundaries (measured against Node v24): request line (multiple spaces, version, illegal characters in url, leading blank line),
// headers (bare LF / bare CR, control characters, 0xA0 not whitespace, continuation lines, empty values), Content-Length (empty, overflow, OWS),
// chunked (extensions, trailer, uppercase hex, leading 0, length overflow, space after length), multi-line Transfer-Encoding,
// HTTP/1.0 without chunked, HEAD without body, a late response when the client half-closes after sending (Node doesn't wait, just closes).
// With a clientError listener: print code and message, then destroy.
import { createServer } from "node:http";
import { connect } from "node:net";

function send(port: number, raw: string): Promise<string> {
  return new Promise((resolve) => {
    const c = connect(port, "127.0.0.1");
    let out = "";
    let done = false;
    const fin = (): void => { if (done) return; done = true; c.destroy(); resolve(out); };
    c.on("data", (d) => { out += d.toString("latin1"); });
    c.on("error", () => {});
    c.on("close", fin);
    c.on("connect", () => { c.end(Buffer.from(raw, "latin1")); });
    setTimeout(fin, 1500);
  });
}

// Decode the chunked body back to the original text and compare: for several res.write in the same tick, Node 24.21 sends one chunk each, 24.22 merges them into one; both are correct.
function dechunk(body: string): string {
  let out = "";
  let i = 0;
  for (;;) {
    const e = body.indexOf("\r\n", i);
    if (e < 0) return out + "[bad chunked: " + JSON.stringify(body.slice(i)) + "]";
    const n = parseInt(body.slice(i, e), 16);
    if (n === 0) return out + (body.slice(e) === "\r\n\r\n" ? "" : "[trailer " + JSON.stringify(body.slice(e)) + "]");
    out += body.slice(e + 2, e + 2 + n);
    i = e + 2 + n + 2;
  }
}

function show(o: string): string {
  const i = o.indexOf("\r\n\r\n");
  if (i < 0) return JSON.stringify(o);
  const head = o.slice(0, i).split("\r\n");
  const keep = head.filter((l, k) => k === 0 || /^(content-length|transfer-encoding):/i.test(l));
  const body = o.slice(i + 4);
  const chunked = keep.some((l) => /^transfer-encoding: chunked/i.test(l));
  return JSON.stringify(keep.join(" | ") + " || " + (chunked ? "<dechunked> " + dechunk(body) : body));
}

const CASES: [string, string][] = [
  ["async", "GET /async HTTP/1.1\r\nHost: x\r\n\r\n"],
  ["lf", "GET / HTTP/1.1\nHost: x\n\n"],
  ["lf-hdr", "GET / HTTP/1.1\r\nHost: x\nX: y\r\n\r\n"],
  ["lf-end", "GET / HTTP/1.1\r\nHost: x\r\n\n"],
  ["cr", "GET / HTTP/1.1\r\nHost: x\r\nX-V: a\rb\r\n\r\n"],
  ["ctl", "GET / HTTP/1.1\r\nHost: x\r\nX-V: a\x01b\r\n\r\n"],
  ["val-7f", "GET / HTTP/1.1\r\nHost: x\r\nX-V: a\x7fb\r\n\r\n"],
  ["nbsp", "GET / HTTP/1.1\r\nHost: x\r\nX-V: \xa0ab\xa0 \t\r\n\r\n"],
  ["val-tab", "GET / HTTP/1.1\r\nHost: x\r\nX-V:\tv\t\r\n\r\n"],
  ["empty-val", "GET / HTTP/1.1\r\nHost: x\r\nX-V:\r\n\r\n"],
  ["obs-fold", "GET / HTTP/1.1\r\nHost: x\r\nX-V: a\r\n b\r\n\r\n"],
  ["sp-first", "GET / HTTP/1.1\r\n Host: x\r\n\r\n"],
  ["bad-name", "GET / HTTP/1.1\r\nHost: x\r\nX@: v\r\n\r\n"],
  ["sp-url", "GET  /  HTTP/1.1\r\nHost: x\r\n\r\n"],
  ["url-ctl", "GET /a\x01b HTTP/1.1\r\nHost: x\r\n\r\n"],
  ["url-8bit", "GET /\xe4\xb8\xad HTTP/1.1\r\nHost: x\r\n\r\n"],
  ["url-tab", "GET /a\tb HTTP/1.1\r\nHost: x\r\n\r\n"],
  ["lead-crlf", "\r\n\r\nGET / HTTP/1.1\r\nHost: x\r\n\r\n"],
  ["h09", "GET / HTTP/0.9\r\nHost: x\r\n\r\n"],
  ["h2", "GET / HTTP/2.0\r\nHost: x\r\n\r\n"],
  ["h12", "GET / HTTP/1.2\r\nHost: x\r\n\r\n"],
  ["h11x", "GET / HTTP/11.1\r\nHost: x\r\n\r\n"],
  ["cl-ovf", "POST /body HTTP/1.1\r\nHost: x\r\nContent-Length: 99999999999999999999999\r\n\r\n"],
  ["cl-empty", "POST /body HTTP/1.1\r\nHost: x\r\nContent-Length: \r\n\r\n"],
  ["cl-sp", "POST /body HTTP/1.1\r\nHost: x\r\nContent-Length:  3 \r\n\r\nabc"],
  ["cl-plus", "POST /body HTTP/1.1\r\nHost: x\r\nContent-Length: +3\r\n\r\nabc"],
  ["cl-dup-same", "POST /body HTTP/1.1\r\nHost: x\r\nContent-Length: 3\r\nContent-Length: 3\r\n\r\nabc"],
  ["get-body", "GET /body HTTP/1.1\r\nHost: x\r\nContent-Length: 3\r\n\r\nabc"],
  ["ch-ovf", "POST /body HTTP/1.1\r\nHost: x\r\nTransfer-Encoding: chunked\r\n\r\nfffffffffffffffffff\r\n"],
  ["chunk-sp", "POST /body HTTP/1.1\r\nHost: x\r\nTransfer-Encoding: chunked\r\n\r\n3 \r\nabc\r\n0\r\n\r\n"],
  ["chunk-ext", "POST /body HTTP/1.1\r\nHost: x\r\nTransfer-Encoding: chunked\r\n\r\n3;foo=bar\r\nabc\r\n0\r\n\r\n"],
  ["trailer", "POST /body HTTP/1.1\r\nHost: x\r\nTransfer-Encoding: chunked\r\n\r\n3\r\nabc\r\n0\r\nX-T: 1\r\n\r\n"],
  ["chunk-upper", "POST /body HTTP/1.1\r\nHost: x\r\nTransfer-Encoding: chunked\r\n\r\nA\r\n0123456789\r\n0\r\n\r\n"],
  ["chunk-lead0", "POST /body HTTP/1.1\r\nHost: x\r\nTransfer-Encoding: chunked\r\n\r\n00000000000000000003\r\nabc\r\n0\r\n\r\n"],
  ["te-upper", "POST /body HTTP/1.1\r\nHost: x\r\nTransfer-Encoding: CHUNKED\r\n\r\n3\r\nabc\r\n0\r\n\r\n"],
  ["te-two-lines", "POST /body HTTP/1.1\r\nHost: x\r\nTransfer-Encoding: gzip\r\nTransfer-Encoding: chunked\r\n\r\n3\r\nabc\r\n0\r\n\r\n"],
  ["te-identity", "POST /body HTTP/1.1\r\nHost: x\r\nTransfer-Encoding: identity\r\n\r\n"],
  ["abort-body", "POST /body HTTP/1.1\r\nHost: x\r\nContent-Length: 10\r\n\r\nabc"],
  ["h10-stream", "GET /stream HTTP/1.0\r\n\r\n"],
  ["h10-te", "GET /stream HTTP/1.0\r\nTE: chunked\r\n\r\n"],
  ["h11-stream", "GET /stream HTTP/1.1\r\nHost: x\r\n\r\n"],
  ["head", "HEAD / HTTP/1.1\r\nHost: x\r\n\r\n"],
  ["no-host", "GET / HTTP/1.1\r\n\r\n"],
  ["long-url", "GET /" + "a".repeat(20000) + " HTTP/1.1\r\nHost: x\r\n\r\n"],
  ["ws-val", "GET / HTTP/1.1\r\nHost: x\r\nX-V: " + " ".repeat(30000) + "v\r\n\r\n"],
];

async function main(): Promise<void> {
  const server = createServer((req, res) => {
    if (req.url === "/async") { setTimeout(() => res.end("late"), 100); return; }
    if (req.url === "/stream") { res.write("aa"); res.write("bb"); res.end(); return; }
    if (req.url === "/body") {
      let n = 0;
      req.on("data", (d) => { n += d.length; });
      req.on("end", () => { res.end("got " + n + " " + JSON.stringify(req.trailers) + " " + req.complete); });
      req.on("aborted", () => console.log("  aborted"));
      return;
    }
    res.end("u=" + JSON.stringify(req.url) + " v=" + (req.headers["x-v"] === undefined ? "undefined" : JSON.stringify(req.headers["x-v"])) + " " + req.httpVersion);
  });
  server.on("clientError", (...args: unknown[]) => {
    const e = args[0] as NodeJS.ErrnoException;
    console.log("  clientError", e.code, e.message);
    (args[1] as import("node:net").Socket).destroy();
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
  const port = (server.address() as { port: number }).port;
  for (const [name, raw] of CASES) {
    const out = await send(port, raw);
    console.log(name, show(out));
  }
  server.close(() => console.log("closed"));
}
main();
