// query-string + url-parse + ipaddr.js: parse and build generated URLs and query strings (array formats, number / boolean
// parsing, sorting, pick / exclude), resolve relative URLs, and parse / classify / match IPv4 and IPv6 addresses and CIDR ranges.
import queryString from "query-string";
import Url from "url-parse";
import ipaddr from "ipaddr.js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const formats: any[] = ["none", "bracket", "index", "comma", "separator", "bracket-separator", "colon-list-separator"];
function query(i: number): any { const o: any = {}; const n = 2 + rnd(8); for (let k = 0; k < n; k++) { const key = word() + (k % 3); switch (rnd(6)) { case 0: o[key] = rnd(100000); break; case 1: o[key] = word() + " & " + word(); break; case 2: o[key] = [word(), String(rnd(99)), word() + "é"]; break; case 3: o[key] = rnd(2) == 0; break; case 4: o[key] = null; break; default: o[key] = "a=b/" + i + "?c#d"; } } return o; }
function ip4(): string { return rnd(256) + "." + rnd(256) + "." + rnd(256) + "." + rnd(256); }
function ip6(): string { const p: string[] = []; for (let i = 0; i < 8; i++) p.push(rnd(4) == 0 ? "0" : rnd(65536).toString(16)); let s = p.join(":"); if (rnd(3) == 0) s = "::ffff:" + ip4(); else if (rnd(3) == 0) s = p.slice(0, 3).join(":") + "::" + p[7]; return s; }
const privateNets = [ipaddr.parseCIDR("10.0.0.0/8"), ipaddr.parseCIDR("192.168.0.0/16"), ipaddr.parseCIDR("172.16.0.0/12"), ipaddr.parseCIDR("fc00::/7")];
let h = 78, keys = 0, bytes = 0, priv = 0, bad = 0;
const ranges = new Map<string, number>();
for (let i = 0; i < 8000; i++) {
  const f = formats[i % formats.length], opt: any = { arrayFormat: f, arrayFormatSeparator: "|" };
  const q = query(i), s = queryString.stringify(q, { ...opt, skipNull: i % 5 == 0, sort: i % 2 == 0 ? undefined : false });
  const back = queryString.parse(s, { ...opt, parseNumbers: i % 3 == 0, parseBooleans: i % 4 == 0 }); keys += Object.keys(back).length; bytes += s.length; h = hash(h, s + "|" + JSON.stringify(back));
  const href = "https://user:pw@" + word() + ".example.com:" + (8000 + rnd(99)) + "/" + word() + "/" + word() + ".html?" + s + "#" + word();
  const u = new Url(href, true); u.set("hostname", word() + ".org").set("pathname", "/" + word() + "/../" + word()).set("hash", ""); (u.query as any).extra = String(i);
  h = hash(h, u.toString() + "|" + u.origin + "|" + u.username + "|" + u.port + "|" + Object.keys(u.query).length);
  const rel = new Url("../" + word() + "/./x?y=" + rnd(9), href); h = hash(h, rel.href);
  if (i % 3 == 0) { const pu = queryString.parseUrl(href, { parseFragmentIdentifier: true }); h = hash(h, queryString.stringifyUrl({ url: pu.url, query: queryString.pick(s, (k: string) => k.endsWith("1")) as any, fragmentIdentifier: pu.fragmentIdentifier }) + queryString.exclude(href, ["alpha0", "beta1"]).length); }
  const a = rnd(5) == 0 ? word() + ".1.2" : rnd(2) == 0 ? ip4() : ip6();
  if (!ipaddr.isValid(a)) { bad++; continue; }
  const ad: any = ipaddr.process(a), r = ad.range(); ranges.set(ad.kind() + "/" + r, (ranges.get(ad.kind() + "/" + r) ?? 0) + 1);
  for (const net of privateNets) if (ad.kind() === net[0].kind() && ad.match(net)) priv++;
  h = hash(h, ad.toString() + "|" + ad.toNormalizedString() + "|" + ad.toByteArray().length + (ad.kind() === "ipv6" ? ad.toRFC5952String() : ad.toIPv4MappedAddress().toString() + ipaddr.IPv4.networkAddressFromCIDR(ad.toString() + "/" + (8 + rnd(24))).toString()));
}
console.log("keys", keys, "bytes", bytes, "private", priv, "bad", bad, "hash", h);
console.log([...ranges].sort().join(" "));
