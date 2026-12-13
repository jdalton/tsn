// urijs + normalize-url + url-template + urlpattern-polyfill: URI manipulation (parts, queries, relative / absolute
// resolution, normalisation, templates) and URL pattern matching over generated URLs.
import URINs from "urijs";
import normalizeUrl from "normalize-url";
import { parseTemplate } from "url-template";
import { URLPattern } from "urlpattern-polyfill";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const URI: any = (URINs as any).default ?? URINs;
const hosts = ["example.com", "www.Example.org", "sub.domain.co.uk", "localhost", "xn--bcher-kva.example", "192.168.1.20"], exts = ["html", "json", "png", ""];
const url = () => (rnd(8) == 0 ? "HTTP" : "https") + "://" + (rnd(6) == 0 ? "user:p%40ss@" : "") + hosts[rnd(hosts.length)] + (rnd(4) == 0 ? ":" + [80, 443, 8080][rnd(3)] : "") + "/" + word() + (rnd(3) == 0 ? "/../" + word() : "") + "//" + word() + "/./" + word() + (rnd(2) ? "." + exts[rnd(4)] : "/") + (rnd(2) ? "?b=" + rnd(9) + "&a=" + word() + "&utm_source=" + word() + "&a=" + rnd(9) + "&e=%7e" + (rnd(3) == 0 ? "&sp=a+b%20c" : "") : "") + (rnd(3) == 0 ? "#" + word() : "");
const tpls = ["/users/{id}", "/search{?q,page,lang*}", "/{+path}/file{.ext}", "{/segments*}{?list*}", "/x{;a,b}{&c}{#frag}", "/trunc/{name:3}/{empty}{?undef}"].map(t => parseTemplate(t));
const pats = [new URLPattern({ pathname: "/:a/:b*" }), new URLPattern("https://*.example.com/:lang(en|de|fr)?/*"), new URLPattern({ protocol: "http{s}?", hostname: ":sub.domain.co.uk", pathname: "/:file.:ext" }), new URLPattern({ search: "b=:n&*", hash: ":h?" }), new URLPattern("/:id(\\d+)", "https://example.com")];
let h = 221, acc = 0, matched = 0;
for (let i = 0; i < 9000; i++) {
  const u = url(), a = new URI(u), n = a.clone().normalize();
  let s = n.toString() + "|" + a.protocol() + a.hostname() + a.port() + "|" + a.directory() + "|" + a.filename() + "|" + a.suffix() + "|" + a.domain() + a.tld() + a.subdomain() + "|" + JSON.stringify(a.search(true)) + "|" + a.fragment();
  const b = a.clone().addSearch("x", [i, "é"]).removeSearch("b").setSearch({ k: word() }).segment(1, word()).fragment("f" + i).username("").port(i % 3 ? "8443" : "");
  s += "|" + b.href() + "|" + new URI("../" + word() + "/./x?y=1").absoluteTo(n).toString() + "|" + n.relativeTo("https://" + hosts[i % hosts.length] + "/" + word() + "/").toString() + "|" + a.equals(n) + "|" + URI.joinPaths("/a/b", "../c", word()).toString() + "|" + URI.parseQuery("?a=1&a=2&b").a + "|" + URI.buildQuery({ q: [1, "two"], e: "ü" }) + "|" + URI.encodeReserved(word() + " /?&") + "|" + a.is("ip") + a.is("sld") + a.is("punycode");
  s += "|" + normalizeUrl(u, { stripHash: i % 2 == 0, stripWWW: i % 3 == 0, removeTrailingSlash: i % 4 != 0, sortQueryParameters: true, removeQueryParameters: [/^utm_/i], forceHttps: i % 5 == 0, stripAuthentication: i % 2 == 1, removeDirectoryIndex: [/^index\.[a-z]+$/] });
  const t = tpls[i % tpls.length].expand({ id: i, q: word() + " &", page: i % 7, lang: ["en", "de"], path: word() + "/" + word(), ext: exts[i % 3], segments: [word(), "b c"], list: { k: 1, m: "é" }, a: 1, b: "x;y", c: true, frag: word(), name: "abcdef", empty: "" }); s += "|" + t;
  if (i % 4 == 0) { for (const p of pats) { const r = p.exec(i % 8 == 0 ? u : { pathname: a.pathname(), search: a.query(), hash: a.fragment(), hostname: a.hostname(), protocol: a.protocol().toLowerCase() }); if (r) { matched++; s += "|" + JSON.stringify(r.pathname.groups) + JSON.stringify(r.search.groups) + JSON.stringify(r.hostname.groups); } else s += "|-"; } s += pats[0].test("https://x.test/" + word() + "/" + word()); }
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "matched", matched, "hash", h);
