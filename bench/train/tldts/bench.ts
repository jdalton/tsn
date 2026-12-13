// tldts: split generated host names and URLs into public suffix, registrable domain and subdomain (ICANN and private
// suffixes, IPs, punycode labels, invalid input). (with tough-cookie: bench/train/tough-cookie.)
import { parse as tparse, getDomain, getPublicSuffix, getSubdomain, getHostname, getDomainWithoutSuffix } from "tldts";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const tlds = ["com", "co.uk", "org", "github.io", "com.au", "de", "co.jp", "net", "blogspot.com", "io", "gov.uk", "edu", "xn--p1ai", "dev", "s3.amazonaws.com", "k12.ca.us", "local", "notatld"];
const host = () => (rnd(3) ? ["www", "api", "a.b", "cdn-" + rnd(9), "m", "xn--bcher-kva"][rnd(6)] + "." : "") + word() + rnd(30) + "." + tlds[rnd(tlds.length)];
let h = 174, acc = 0;
for (let i = 0; i < 400000; i++) {
  const hst = rnd(40) == 0 ? rnd(256) + "." + rnd(256) + ".1.7" : rnd(60) == 0 ? "[2001:db8::" + rnd(9999) + "]" : rnd(50) == 0 ? word() + "_" + word() + "..com" : host(), url = "http" + (rnd(2) ? "s" : "") + "://" + (rnd(9) == 0 ? "user:pw@" : "") + hst + (rnd(4) == 0 ? ":8" + rnd(999) : "") + "/" + word() + "?q=" + rnd(99);
  const p = tparse(i % 3 == 0 ? url : hst, { allowPrivateDomains: i % 2 == 0, detectIp: i % 5 != 0, extractHostname: i % 3 == 0 || i % 7 != 0 });
  acc += (p.isIcann ? 1 : 0) + (p.isPrivate ? 2 : 0) + (p.isIp ? 4 : 0);
  if (i % 4 == 0) h = hash(h, p.hostname + "|" + p.domain + "|" + p.publicSuffix + "|" + p.subdomain + "|" + p.domainWithoutSuffix);
  if (i % 16 == 0) h = hash(h, getDomain(url) + "|" + getPublicSuffix(hst, { allowPrivateDomains: true }) + "|" + getSubdomain("x." + hst) + "|" + getHostname(url) + "|" + getDomainWithoutSuffix(hst, { validHosts: ["local"] }));
}
console.log("acc", acc, "hash", h);
