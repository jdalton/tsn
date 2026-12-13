// tough-cookie + tldts: parse and store generated Set-Cookie headers in a cookie jar (domain / path matching, expiry, secure,
// same-site), read them back for generated URLs, and split generated host names into public suffix, domain and subdomain.
import { Cookie, CookieJar, MemoryCookieStore, domainMatch, pathMatch, canonicalDomain } from "tough-cookie";
import { parse as tparse, getDomain, getPublicSuffix, getSubdomain } from "tldts";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const tlds = ["com", "co.uk", "org", "github.io", "com.au", "de", "co.jp", "net", "blogspot.com", "io", "gov.uk", "edu", "xn--p1ai", "dev"];
const host = () => (rnd(3) ? ["www", "api", "a.b", "cdn-" + rnd(9), "m"][rnd(5)] + "." : "") + word() + rnd(30) + "." + tlds[rnd(tlds.length)];
let h = 174, acc = 0, stored = 0, sent = 0;
const now = new Date(1700000000000);
for (let round = 0; round < 200; round++) {
  const jar = new CookieJar(new MemoryCookieStore(), { rejectPublicSuffixes: true, looseMode: round % 2 == 0 }); const hosts: string[] = []; for (let i = 0; i < 25; i++) hosts.push(host());
  for (let i = 0; i < 160; i++) {
    const hst = hosts[rnd(hosts.length)], url = "http" + (rnd(2) ? "s" : "") + "://" + hst + "/" + word() + "/" + word() + "?q=" + rnd(99), dom = getDomain(hst);
    const sc = word() + rnd(20) + "=" + word() + rnd(1000) + (rnd(3) == 0 ? "; Domain=" + (rnd(4) ? dom : tlds[rnd(5)]) : "") + (rnd(2) ? "; Path=/" + (rnd(2) ? word() : "") : "") + (rnd(4) == 0 ? "; Max-Age=" + (rnd(5000) - 500) : rnd(4) == 0 ? "; Expires=" + new Date(now.getTime() + (rnd(200) - 50) * 86400000).toUTCString() : "") + (rnd(3) == 0 ? "; Secure" : "") + (rnd(3) == 0 ? "; HttpOnly" : "") + (rnd(3) == 0 ? "; SameSite=" + ["Lax", "Strict", "None"][rnd(3)] : "") + (rnd(9) == 0 ? "; Priority=High; foo=bar" : "");
    const ck = Cookie.parse(sc, { loose: true }); if (ck) { acc += ck.cookieString().length + (ck.TTL(now.getTime()) > 0 ? 1 : 0) + (ck.validate() ? 1 : 0); h = hash(h, ck.toString() + JSON.stringify(ck.toJSON()).length); }
    try { if (jar.setCookieSync(sc, url, { now, ignoreError: false })) stored++; } catch (e: any) { acc += 3; }
    if (i % 4 == 3) { const u = "https://" + hosts[rnd(hosts.length)] + "/" + word() + "/x", s = jar.getCookieStringSync(u, { now, sameSiteContext: ["strict", "lax", "none"][rnd(3)] as any }), list = jar.getCookiesSync(u, { now, allPaths: true }); sent += list.length; h = hash(h, s + list.length); }
    const p = tparse(i % 5 == 0 ? url : hst, { allowPrivateDomains: i % 2 == 0 }); acc += (p.isIcann ? 1 : 0) + (p.isPrivate ? 2 : 0) + (domainMatch(hst, dom ?? "x") ? 1 : 0) + (pathMatch("/" + word() + "/a", "/" + words[rnd(4)]) ? 1 : 0);
    h = hash(h, p.domain + "|" + p.publicSuffix + "|" + p.subdomain + "|" + p.domainWithoutSuffix + "|" + getPublicSuffix(hst, { allowPrivateDomains: true }) + "|" + getSubdomain("x." + hst) + "|" + canonicalDomain(hst.toUpperCase()));
  }
  const ser = jar.serializeSync()!, back = CookieJar.deserializeSync(ser); acc += ser.cookies.length + back.getCookiesSync("https://" + hosts[0] + "/", { now }).length; jar.removeAllCookiesSync();
}
console.log("stored", stored, "sent", sent, "acc", acc, "hash", h);
