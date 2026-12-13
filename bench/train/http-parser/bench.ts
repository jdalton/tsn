// http-parser-js: the HTTP/1.x parser in JavaScript — feed generated request and response messages in arbitrary chunks
// (headers, Content-Length and chunked bodies, keep-alive pipelines, upgrades, malformed input) and collect the events.
import hpNs from "http-parser-js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const HTTPParser: any = (hpNs as any).HTTPParser ?? (hpNs as any).default.HTTPParser;
function request(): string { const m = ["GET", "POST", "PUT", "DELETE", "OPTIONS"][rnd(5)], body = m == "POST" || m == "PUT" ? JSON.stringify({ a: word(), n: rnd(1e6), l: Array.from({ length: rnd(20) }, () => word()) }) : ""; let s = m + " /" + word() + "/" + word() + "?q=" + word() + "&n=" + rnd(99) + " HTTP/1." + rnd(2) + "\r\nHost: " + word() + ".example.com\r\nUser-Agent: bench/" + rnd(9) + "\r\nAccept: */*\r\nX-" + word() + ": " + word() + " " + word() + "\r\n"; if (rnd(3) == 0) s += "Connection: " + (rnd(2) ? "keep-alive" : "close") + "\r\n"; if (body) { if (rnd(2)) s += "Content-Length: " + body.length + "\r\n\r\n" + body; else { s += "Transfer-Encoding: chunked\r\n\r\n"; for (let p = 0; p < body.length;) { const n = 1 + rnd(30), c = body.slice(p, p + n); s += c.length.toString(16) + "\r\n" + c + "\r\n"; p += n; } s += "0\r\n" + (rnd(3) == 0 ? "X-Trailer: " + word() + "\r\n" : "") + "\r\n"; } } else s += "\r\n"; return s; }
function response(): string { const code = [200, 201, 204, 301, 304, 404, 500][rnd(7)], body = code == 204 || code == 304 ? "" : "<p>" + Array.from({ length: rnd(40) }, () => word()).join(" ") + "</p>"; return "HTTP/1.1 " + code + " " + ["OK", "Whatever", "Moved"][rnd(3)] + "\r\nServer: bench\r\nContent-Type: text/html; charset=utf-8\r\nSet-Cookie: a=" + word() + "\r\nSet-Cookie: b=" + rnd(99) + "\r\n" + (code == 204 || code == 304 ? "" : "Content-Length: " + body.length + "\r\n") + "\r\n" + body; }
let h = 238, msgs = 0, bodyBytes = 0, errors = 0;
function run(kind: any, data: string, i: number) {
  const p = new HTTPParser(kind); let s = "";
  p[HTTPParser.kOnHeadersComplete] = (info: any) => { s += "H" + (info.method != null ? HTTPParser.methods[info.method] : "") + (info.url || "") + (info.statusCode || "") + (info.statusMessage || "") + info.versionMajor + "." + info.versionMinor + ":" + info.headers.length + ":" + info.headers.join(",").length + (info.shouldKeepAlive ? "K" : "C") + (info.upgrade ? "U" : ""); };
  p[HTTPParser.kOnBody] = (chunk: any, off: number, len: number) => { bodyBytes += len; let c = 0; for (let k = 0; k < len; k++) c = (Math.imul(c, 31) + chunk[off + k]) | 0; s += "B" + len + ":" + c; };
  p[HTTPParser.kOnMessageComplete] = () => { msgs++; s += "E"; };
  p[HTTPParser.kOnHeaders] = (t: string[]) => { s += "T" + t.join("="); };
  const buf = Buffer.from(data, "latin1");
  for (let pos = 0; pos < buf.length;) { const n = i % 3 == 0 ? buf.length : 1 + rnd(60), r = p.execute(buf.subarray(pos, pos + n)); if (r instanceof Error) { errors++; s += "X" + r.message; break; } pos += n; }
  p.finish(); h = hash(h, s);
}
for (let i = 0; i < 13000; i++) {
  let req = ""; for (let k = 0; k < 1 + rnd(4); k++) req += request(); if (i % 41 == 0) req += "GARBAGE \x01\x02 HTTP\r\n\r\n"; if (i % 53 == 0) req = "GET /chat HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n\r\nrawdata";
  run(HTTPParser.REQUEST, req, i);
  let res = ""; for (let k = 0; k < 1 + rnd(3); k++) res += response(); run(HTTPParser.RESPONSE, res, i + 1);
}
console.log("messages", msgs, "body", bodyBytes, "errors", errors, "hash", h);
