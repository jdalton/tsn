// node:http response boundaries: 204 / 304 / HEAD without body, 1xx, custom status text, array headers, explicit Content-Length /
// Transfer-Encoding, removeHeader("Date"), setHeader / writeHead after headers are sent throws (code and message),
// illegal status code, end twice, write after end. Print the raw response (drop the Date / Connection / Keep-Alive lines).
import { createServer } from "node:http";
import { connect } from "node:net";

function send(port: number, raw: string): Promise<string> {
  return new Promise((resolve) => {
    const c = connect(port, "127.0.0.1");
    let out = "";
    c.on("data", (d) => { out += d.toString("latin1"); });
    c.on("error", () => {});
    c.on("close", () => resolve(out));
    c.on("connect", () => { c.write(raw); });
    setTimeout(() => { c.destroy(); }, 1500);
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

function errInfo(f: () => void): string {
  try { f(); return "no throw"; } catch (e) { const x = e as NodeJS.ErrnoException; return x.name + " " + x.code + " " + x.message; }
}

async function main(): Promise<void> {
  const server = createServer((req, res) => {
    const u = req.url;
    if (u === "/204") { res.writeHead(204); res.end("body"); return; }
    if (u === "/304") { res.statusCode = 304; res.setHeader("ETag", "\"x\""); res.end("body"); return; }
    if (u === "/head") { res.write("abc"); res.end("def"); return; }
    if (u === "/404") { res.statusCode = 404; res.end(); return; }
    if (u === "/msg") { res.writeHead(201, "Made It", { "X-A": "1" }); res.end("m"); return; }
    if (u === "/arr") { res.setHeader("X-Multi", ["a", "b"]); res.appendHeader("X-Multi", "c"); res.setHeader("Set-Cookie", ["k=1", "j=2"]); res.end("arr"); return; }
    if (u === "/cl") { res.setHeader("Content-Length", 3); res.end("abc"); return; }
    if (u === "/te") { res.setHeader("Transfer-Encoding", "chunked"); res.write("ab"); res.end("cd"); return; }
    if (u === "/nodate") { res.removeHeader("Date"); res.end("nd"); return; }
    if (u === "/headers") {
      res.setHeader("X-Up", "v");
      console.log("getHeaderNames", res.getHeaderNames().join(","), res.hasHeader("x-up"), String(res.getHeader("X-UP")));
      res.end("h");
      console.log("after end", errInfo(() => res.setHeader("X-Late", "1")));
      console.log("writeHead after", errInfo(() => res.writeHead(200)));
      return;
    }
    if (u === "/badstatus") {
      console.log("status 99", errInfo(() => res.writeHead(99)));
      console.log("status 1000", errInfo(() => res.writeHead(1000)));
      res.end("bs");
      return;
    }
    if (u === "/twice") {
      res.on("error", (e: NodeJS.ErrnoException) => console.log("res error", e.code, e.message));
      res.end("once");
      console.log("write after end returned", res.write("x"));
      return;
    }
    res.end("?");
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
  const port = (server.address() as { port: number }).port;
  for (const p of ["/204", "/304", "/head", "/404", "/msg", "/arr", "/cl", "/te", "/nodate", "/headers", "/badstatus", "/twice"]) {
    const method = p === "/head" ? "HEAD" : "GET";
    const out = await send(port, method + " " + p + " HTTP/1.1\r\nHost: x\r\n\r\n");
    const k = out.indexOf("\r\n\r\n");
    const head = k < 0 ? out : out.slice(0, k);
    let body = k < 0 ? "" : out.slice(k + 4);
    if (/\r\ntransfer-encoding: chunked/i.test(head)) body = "<dechunked> " + dechunk(body);
    console.log(p, JSON.stringify(head.split("\r\n").filter((l) => !/^(date|connection|keep-alive):/i.test(l)).join("|") + " || " + body));
  }
  server.close(() => console.log("closed"));
}
main();
