// mime-types + content-type + content-disposition + negotiator + set-cookie-parser + range-parser + http-errors + statuses +
// bytes: the header helpers of a web server run over generated requests and responses.
import mime from "mime-types";
import * as contentType from "content-type";
import * as contentDisposition from "content-disposition";
import Negotiator from "negotiator";
import setCookie from "set-cookie-parser";
import * as rangeParser from "range-parser";
import createError from "http-errors";
import * as statuses from "statuses";
import bytes from "bytes";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const exts = ["html", "json", "png", "tar.gz", "mjs", "woff2", "txt", "unknownext", "svg", "mp4", "md", "wasm", "csv", "pdf"], types = ["text/html", "application/json", "image/*", "*/*", "text/plain", "application/xml", "image/webp", "application/vnd.api+json"], langs = ["en", "en-US", "fr", "de-CH", "ja", "*", "pt-BR"], encs = ["gzip", "br", "deflate", "identity", "*"];
function acc(list: string[]): string { let s = ""; const n = 1 + rnd(4); for (let i = 0; i < n; i++) s += (i ? ", " : "") + list[rnd(list.length)] + (rnd(2) ? ";q=0." + (1 + rnd(9)) : ""); return s; }
let h = 157, n = 0, errs = 0;
for (let i = 0; i < 12000; i++) {
  const file = word() + " " + (rnd(5) == 0 ? "é中" : word()) + "." + exts[rnd(exts.length)], t = mime.lookup(file), ct = mime.contentType(file) || "application/octet-stream";
  let s = String(t) + "|" + ct + "|" + (t ? mime.extension(t) + "/" + mime.charset(t) : "-");
  const parsed = contentType.parse(ct + (rnd(3) == 0 ? "; boundary=\"--" + word() + "\"; x=" + rnd(9) : "")); s += "|" + parsed.type + JSON.stringify(parsed.parameters) + contentType.format({ type: parsed.type, parameters: { ...parsed.parameters, v: "a b" } });
  const cd = contentDisposition.create(file, { type: rnd(2) ? "inline" : "attachment", fallback: rnd(3) != 0 }), pcd = contentDisposition.parse(cd); s += "|" + cd + "|" + pcd.type + ":" + pcd.parameters.filename;
  const neg = new Negotiator({ headers: { accept: acc(types), "accept-language": acc(langs), "accept-encoding": acc(encs), "accept-charset": "utf-8, iso-8859-1;q=0.5" } });
  s += "|" + neg.mediaType(["application/json", "text/html", "image/png"]) + "|" + neg.mediaTypes().join(",") + "|" + neg.language(["en", "fr", "de", "ja"]) + "|" + neg.encodings(["gzip", "br", "identity"]).join(",") + "|" + neg.charset(["iso-8859-1", "utf-8"]);
  const cookies = setCookie.parse([word() + "=" + rnd(1e6) + "; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=" + rnd(9999), "sid=" + encodeURIComponent(word() + " &=") + "; Domain=.example.com; Expires=Wed, 21 Oct 2026 07:28:00 GMT" + (rnd(2) ? "; Partitioned" : "")], { map: i % 2 == 0 } as any) as any; s += "|" + JSON.stringify(cookies).length + setCookie.splitCookiesString("a=1; Expires=Wed, 21 Oct 2026 07:28:00 GMT, b=2, c=3; Path=/").length;
  const size = 1000 + rnd(100000), r = rangeParser.parse(size, ["bytes=0-" + rnd(999), "bytes=-" + rnd(500), "bytes=" + rnd(900) + "-", "bytes=0-10, 5-20, 900-", "items=0-5", "bytes=" + (size + 5) + "-", "garbage"][rnd(7)]), rs = i % 2 == 0 ? rangeParser.combineRanges(r.ranges) : r.ranges; s += "|" + r.code + r.type + rs.map((x: any) => x.start + "-" + x.end).join(",") + (rs.length && r.type ? rangeParser.format({ type: r.type, ranges: rs }) : "");
  const code = [400, 401, 403, 404, 409, 418, 422, 429, 500, 502, 503][rnd(11)], e = rnd(2) ? createError(code, word(), { detail: i }) : createError(code, { detail: i }); if (e.expose) errs++; s += "|" + e.status + e.name + e.message + (createError.isHttpError(e) ? "H" : "") + statuses.message[code] + (statuses.isRetry(code) ? "R" : "") + (statuses.isEmpty(204) ? "E" : "") + (statuses.isRedirect(300 + (i % 9)) ? "D" : "") + statuses.codes.length;
  s += "|" + bytes(size * rnd(100000)) + bytes.format(size * 1024, { unitSeparator: " ", decimalPlaces: 1, thousandsSeparator: "," }) + bytes.parse(rnd(900) + ["kb", "MB", "gb", " TB", "b"][rnd(5)]);
  n += s.length; if (i % 3 == 0) h = hash(h, s);
}
console.log("bytes", n, "exposed", errs, "hash", h, Object.keys(mime.types).length > 500);
