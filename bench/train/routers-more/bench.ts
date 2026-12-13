// url-pattern + trek-router + safe-regex: match and build URLs from patterns with named, optional and wildcard
// segments; a radix-tree router with parameters and catch-alls; and a star-height check of regular expressions.
import UrlPatternNs from "url-pattern";
import RouterNs from "trek-router";
import safeNs from "safe-regex";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const fn = (m: any) => typeof m == "function" ? m : m.default, UrlPattern = fn(UrlPatternNs), Router = fn(RouterNs), safe = fn(safeNs);
const pats = ["/api/users/:id", "/api/users/:id/posts(/:post)", "/files/*", "(http(s)\\://)(:subdomain.):domain.:tld(/*)", "/v:major(.:minor)/*", "/shop/:category/:item(/reviews/:page)", "/:lang/docs/:section"].map(p => new UrlPattern(p)), rx = new UrlPattern(/^\/regex\/(\d+)\/([a-z]+)$/, ["num", "name"]);
const router = new Router(), routes = ["/", "/users", "/users/:id", "/users/:id/books/:book", "/static/*", "/api/v1/:resource/:id/edit", "/about/team", "/about/:member", "/files/:dir/*", "/search/:q"]; routes.forEach((r, k) => { router.add("GET", r, "h" + k); if (k % 2) router.add("POST", r, "p" + k); });
const regs = ["(a+)+$", "^[a-z]+\\d{2,4}$", "(x+x+)+y", "\\blocation\\s*:[^:\\n]+\\b(Oakland|San Francisco)\\b", "(a|aa)+", "^(\\w+\\s?)*$", "foo|bar|baz", "([a-z]+)*=", "\\d+(\\.\\d+)?", "((a+)b)+c"];
let h = 306, acc = 0;
for (let i = 0; i < 40000; i++) {
  const id = rnd(100000), w = word(), url = ["/api/users/" + id, "/api/users/" + id + "/posts/" + rnd(99), "/files/" + w + "/" + word() + ".txt", "https://www." + w + ".com/" + word() + "/" + id, "/v" + rnd(9) + "." + rnd(9) + "/" + w, "/shop/" + w + "/" + id + (i % 2 ? "/reviews/" + rnd(9) : ""), "/en/docs/" + w, "/regex/" + id + "/" + w, "/nothing/" + w][i % 9];
  let s = ""; for (const p of pats) { const m = p.match(url); if (m) s += JSON.stringify(m); } const m2 = rx.match(url); if (m2) s += m2.num + m2.name; s += "|" + pats[0].stringify({ id }) + pats[5].stringify(i % 2 ? { category: w, item: id } : { category: w, item: id, page: 2 }) + pats[4].stringify({ major: 1, minor: i % 3 ? undefined : 2, _: w });
  const path = ["/", "/users", "/users/" + id, "/users/" + id + "/books/" + w, "/static/js/" + w + ".js", "/api/v1/" + w + "/" + id + "/edit", "/about/team", "/about/" + w, "/files/" + w + "/a/b/c", "/search/" + w, "/missing/" + id][i % 11], r = router.find(i % 3 ? "GET" : "POST", path); s += "|" + r[0] + ":" + (r[1] || []).map((p: any) => p.name + "=" + p.value).join(",");
  if (i % 16 == 0) s += "|" + safe(regs[(i >> 4) % regs.length]) + safe(regs[(i >> 4) % regs.length], { limit: 2 }) + safe(new RegExp(w + "+" + (i % 32 ? "" : "(b*)*")));
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "hash", h);
