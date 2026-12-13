// whatwg-url (+ tr46, webidl-conversions) + uri-js: parse generated URLs with the WHATWG algorithm (special schemes, IPv4 /
// IPv6 hosts, IDNA, percent-encoding, relative resolution, setters, URLSearchParams) and RFC 3986 parse / resolve / normalize.
import whatwg from "whatwg-url";
import * as URIns from "uri-js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const { URL: WURL, URLSearchParams: WParams, parseURL, serializeURL, basicURLParse } = whatwg as any;
const URI: any = (URIns as any).default ?? URIns;
const hosts = ["example.com", "EXAMPLE.org", "bücher.example", "xn--bcher-kva.example", "127.0.0.1", "0x7f.1", "[::1]", "[2001:db8::ff00:42:8329]", "日本語.jp", "a.b.c.d.example.co.uk", "localhost", "192.168.0.300"], schemes = ["http", "https", "ftp", "ws", "file", "mailto", "data", "custom+x", "blob"];
function url(): string { const s = schemes[rnd(schemes.length)]; if (s == "mailto") return "mailto:" + word() + "@" + hosts[rnd(3)] + "?subject=" + word() + "%20x"; if (s == "data") return "data:text/plain;base64," + word(); if (s == "file") return "file:///C:/" + word() + "/../" + word() + ".txt";
  return s + "://" + (rnd(4) == 0 ? word() + ":p%40ss@" : "") + hosts[rnd(hosts.length)] + (rnd(3) == 0 ? ":" + [80, 443, 8080, 21, 65536][rnd(5)] : "") + "/" + word() + "/./" + (rnd(3) == 0 ? "../" : "") + word() + " é/" + (rnd(2) ? "?q=" + word() + "&a b=" + rnd(9) + "&q=" + rnd(9) + "#frag ment" : ""); }
const rels = ["../x", "./y?z=1", "//other.example/p", "/abs/path", "?only=query", "#hash", "g;x=1/../y", "http:relative", "  spaced  ", ""];
let h = 158, ok = 0, bad = 0;
for (let i = 0; i < 6000; i++) {
  const s = url();
  try { const u = new WURL(s); ok++; let t = u.href + "|" + u.origin + "|" + u.protocol + u.host + u.port + u.pathname + u.search + u.hash + u.username;
    if (i % 3 == 0) { u.searchParams.append("added", "v " + i); u.searchParams.sort(); u.searchParams.delete("q"); u.hash = "h" + i; u.pathname = "/new path/" + word(); try { u.port = String(rnd(70000)); u.hostname = hosts[rnd(hosts.length)].replace(/[\[\]]/g, ""); u.protocol = schemes[rnd(4)]; } catch (e) { bad++; } t += "|" + u.href + "|" + [...u.searchParams.keys()].join(","); }
    const rel = new WURL(rels[i % rels.length], u); t += "|" + rel.href; h = hash(h, t); } catch (e: any) { bad++; h = hash(h, "bad:" + s.length); }
  const rec = basicURLParse(s); if (rec) h = hash(h, serializeURL(rec, true) + (rec.host === null ? "" : typeof rec.host));
  if (i % 4 == 0) { const p = new WParams("a=1&b=%F0%9F%98%80&a=3&c=x+y&" + word() + "=" + word()); p.set("z", "é&="); h = hash(h, p.toString() + p.getAll("a").join() + p.has("c") + [...p].length); }
  const c = URI.parse(s); h = hash(h, (c.scheme ?? "") + "|" + (c.host ?? "") + "|" + (c.port ?? "") + "|" + (c.path ?? "") + "|" + (c.error ?? "") + "|" + URI.normalize(s) + "|" + URI.resolve(s, rels[i % 7]) + "|" + URI.serialize({ scheme: "https", host: hosts[i % 4], path: "/" + word(), query: "x=" + i }) + URI.equal(s, s.toLowerCase()) + URI.escapeComponent(word() + " /?") );
}
console.log("ok", ok, "bad", bad, "hash", h, parseURL("https://example.com:8443/a?b#c").port);
