// cookie: build Cookie request headers and Set-Cookie values from generated sessions (names, encoded values, attributes),
// parse them back (parseCookie, parseSetCookie) and stringify again with every attribute.
import * as cookie from "cookie";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const sites: any[] = ["strict", "lax", "none", true];
let h = 10, pairs = 0, bytes = 0, errs = 0;
for (let i = 0; i < 30000; i++) {
  let header = "";
  const n = 3 + rnd(10);
  for (let k = 0; k < n; k++) {
    const v = rnd(4) == 0 ? '"' + word() + '"' : rnd(4) == 0 ? encodeURIComponent(word() + " = ü; " + word()) : word() + rnd(100000).toString(36);
    header += (k ? (rnd(5) == 0 ? ";  " : "; ") : "") + word() + "_" + k + "=" + v;
  }
  if (rnd(6) == 0) header += "; flagonly; sid=dup";
  const jar = cookie.parseCookie(header, i % 5 == 0 ? { decode: (s: string) => s.toUpperCase() } : undefined);
  for (const k in jar) { pairs++; h = hash(h, k + "=" + jar[k]); }
  const set = cookie.stringifySetCookie({ name: "sid_" + (i % 97), value: word() + "/" + i + " é", maxAge: i % 7 == 0 ? undefined : 3600 + i, domain: i % 3 == 0 ? "example.com" : undefined, path: "/" + word(),
    expires: i % 4 == 0 ? new Date(1700000000000 + i * 86400000) : undefined, httpOnly: (i & 1) == 0, secure: (i & 2) == 0, sameSite: sites[i % 4], partitioned: i % 11 == 0, priority: i % 9 == 0 ? "high" : undefined });
  const ps = cookie.parseSetCookie(set); h = hash(h, ps.name + ps.value + ps.path + ps.maxAge + ps.sameSite + ps.httpOnly); bytes += cookie.stringifyCookie(jar).length;
  bytes += set.length; h = hash(h, set);
  try { cookie.stringifySetCookie(i % 2 == 0 ? { name: "bad name", value: "v" } : { name: "ok", value: "v", domain: "bad domain;" }); } catch (e: any) { errs++; h = hash(h, e.message); }
}
console.log("pairs", pairs, "bytes", bytes, "errs", errs, "hash", h);
