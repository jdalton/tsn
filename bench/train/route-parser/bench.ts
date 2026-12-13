// route-parser: route specs with params, splats and optional groups matched against generated URLs, and reversed.
import Route from "route-parser";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
const specs = ["/users/:id", "/users/:id/posts/:post", "/files/*path", "/a(/:b)(/:c)", "/:lang/docs(/:section)/*rest", "/search?q=:q", "/api/v:ver/:res(/:id)", "/:x.:ext", "/static/*", "/u/:user/repos(/:repo(/tree/*ref))"];
const routes = specs.map((s) => new Route(s));
function url(): string { let s = ""; const n = 1 + rnd(5); for (let i = 0; i < n; i++) s += "/" + (rnd(4) == 0 ? ["users", "files", "a", "api", "u", "static", "search"][rnd(7)] : word() + (rnd(3) == 0 ? rnd(99) : "")); if (rnd(5) == 0) s += "." + ["js", "css", "md"][rnd(3)]; if (rnd(6) == 0) s += "?q=" + word(); return s; }
let h = 11, m = 0;
for (let i = 0; i < 40000; i++) {
  const u = url();
  for (let r = 0; r < routes.length; r++) { const res = routes[r].match(u); if (res) { m++; h = hash(h, r + JSON.stringify(res)); const back = routes[r].reverse(res); h = hash(h, String(back)); if (i % 4000 == 0) console.log(specs[r], u, JSON.stringify(res), back); } }
}
for (const r of routes) console.log(r.reverse({ id: 7, post: "p", path: "x/y", b: "B", lang: "en", rest: "r", q: "w", ver: 2, res: "items", x: "f", ext: "txt", user: "me", repo: "tsn" }));
console.log("matches", m, "hash", h);
