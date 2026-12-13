// linkifyjs: find URLs, e-mail addresses and custom-scheme links in generated prose (with punctuation, brackets, ports,
// query strings, IDN and TLD edge cases), tokenize, test single strings and collect the link kinds.
import * as linkify from "linkifyjs";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
linkify.registerCustomProtocol("ftp"); linkify.registerCustomProtocol("slack", true);
const tlds = ["com", "org", "io", "co.uk", "dev", "museum", "xn--p1ai", "invalidtld", "de"];
function link(): string {
  switch (rnd(10)) {
    case 0: return "https://" + word() + "." + tlds[rnd(tlds.length)] + "/" + word() + "/" + word() + "?q=" + rnd(99) + "&x=" + word() + "#" + word();
    case 1: return "www." + word() + ".com";
    case 2: return word() + "." + word() + "@" + word() + ".org";
    case 3: return "(see http://" + word() + ".io:" + (1000 + rnd(9000)) + "/a_(b))";
    case 4: return word() + "." + tlds[rnd(tlds.length)] + ",";
    case 5: return "mailto:" + word() + "@" + word() + ".dev?subject=" + word();
    case 6: return "ftp://" + word() + ":pw@" + word() + ".com/pub/" + word() + ".tar.gz.";
    case 7: return "slack://open?team=" + rnd(999);
    case 8: return "http://localhost:" + (3000 + rnd(100)) + "/" + word() + " and 192.168." + rnd(255) + "." + rnd(255) + ":80";
    default: return word() + "@" + word() + " not.a.link.. " + word() + ".." + word() + " http://";
  }
}
function prose(): string { let s = ""; const n = 20 + rnd(60); for (let i = 0; i < n; i++) s += (rnd(5) == 0 ? link() : word()) + (rnd(8) == 0 ? ". " : rnd(9) == 0 ? "\n" : " "); return s; }
let h = 75, links = 0, toks = 0, yes = 0;
const kinds = new Map<string, number>();
for (let i = 0; i < 2500; i++) {
  const t = prose();
  const found = linkify.find(t, i % 3 == 0 ? { defaultProtocol: "https", validate: { url: (v: string) => !v.includes("invalidtld") } } : undefined);
  for (const f of found) { links++; kinds.set(f.type, (kinds.get(f.type) ?? 0) + 1); h = hash(h, f.href + "|" + f.start + "|" + f.isLink); }
  if (i % 4 == 0) { const ts = linkify.tokenize(t); toks += ts.length; for (let k = 0; k < ts.length; k += 9) h = hash(h, ts[k].t + ts[k].toString().length); links += linkify.find(t, "email").length; }
  const one = link(); if (linkify.test(one)) yes++; if (linkify.test(one, "url")) yes++;
}
console.log("links", links, "tokens", toks, "yes", yes, "hash", h, [...kinds].sort().join(";"));
