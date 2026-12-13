// FAILS on v2: run: "code generation from strings (Function / new Function) not supported yet" (find-my-way/lib/constrainer.js:173). The workload without find-my-way is bench/train/routers.
// trouter + regexparam + radix3 + route-recognizer + find-my-way: register generated route tables (static, parameters,
// optional parameters, wildcards, methods) in five routers and look generated request paths up in each.
import { Trouter } from "trouter";
import { parse as rparse, inject } from "regexparam";
import { createRouter, toRouteMatcher } from "radix3";
import RouteRecognizer from "route-recognizer";
import FindMyWay from "find-my-way";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const segs = ["users", "posts", "comments", "api", "v1", "v2", "admin", "files", "teams", "settings", "search", "tags"], methods: any[] = ["GET", "POST", "PUT", "DELETE"];
const routes: { m: string; p: string }[] = [], seen = new Set<string>();
while (routes.length < 160) { let p = ""; const n = 1 + rnd(4); for (let i = 0; i < n; i++) p += "/" + (rnd(3) == 0 ? ":p" + i : segs[rnd(segs.length)]); if (rnd(8) == 0) p += "/*"; const m = methods[rnd(4)], key = m + p.replace(/:p\d/g, ":"); if (seen.has(key)) continue; seen.add(key); routes.push({ m, p }); }
const tr = new Trouter<number>(), rx = createRouter<{ id: number }>(), rr = new (RouteRecognizer as any)(), fmw = FindMyWay({ ignoreTrailingSlash: true, caseSensitive: false });
const compiled: { m: string; id: number; keys: string[] | false; pattern: RegExp }[] = [];
let regs = 0;
routes.forEach((r, id) => { tr.add(r.m as any, r.p, id); const c = rparse(r.p); compiled.push({ m: r.m, id, keys: c.keys, pattern: c.pattern }); if (!r.p.endsWith("*")) { rx.insert("/" + r.m + r.p, { id }); } else rx.insert("/" + r.m + r.p.replace("*", "**"), { id });
  rr.add([{ path: "/" + r.m + r.p.replace("*", "*rest"), handler: id }]); try { fmw.on(r.m as any, r.p, () => id); regs++; } catch (e) { /* find-my-way refuses routes that collide after its own normalisation */ } });
const matcher = toRouteMatcher(rx);
function path(): string { const r = routes[rnd(routes.length)]; let p = r.p.replace(/:p\d/g, () => (rnd(2) ? String(rnd(100000)) : word())).replace("*", word() + "/" + word() + ".png"); if (rnd(6) == 0) p = p + "/" + word(); if (rnd(10) == 0) p = p.toUpperCase(); if (rnd(10) == 0) p += "?q=" + rnd(9); return p; }
let h = 159, hits = [0, 0, 0, 0, 0], params = 0;
for (let i = 0; i < 40000; i++) {
  const m = methods[rnd(4)], full = path(), p = full.split("?")[0];
  const a = tr.find(m, p); if (a.handlers.length) { hits[0]++; params += Object.keys(a.params).length; }
  let b = -1; for (const c of compiled) if (c.m == m && c.pattern.test(p)) { b = c.id; break; } if (b >= 0) hits[1]++;
  const c = rx.lookup("/" + m + p); if (c) { hits[2]++; params += c.params ? Object.keys(c.params).length : 0; }
  const d = rr.recognize("/" + m + full); if (d && d.length) { hits[3]++; params += Object.keys(d[0].params).length + Object.keys(d.queryParams).length; }
  const e = fmw.find(m, full); if (e) { hits[4]++; params += Object.keys(e.params).length; }
  if (i % 8 == 0) h = hash(h, p + ":" + (a.handlers[0] ?? -1) + ":" + b + ":" + (c ? c.id : -1) + ":" + (d && d.length ? d[0].handler : -1) + ":" + (e ? (e.handler as any)() : -1) + ":" + (i % 64 == 0 ? matcher.matchAll("/" + m + p).length : ""));
}
console.log("hits", hits.join(","), "params", params, "registered", regs, "hash", h, inject("/users/:id/books/:title?", { id: "7" }), fmw.prettyPrint().length > 100);
