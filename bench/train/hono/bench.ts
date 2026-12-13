// hono: a web framework on the Fetch API objects — routes with parameters, wildcards and regex constraints, middleware
// chains, grouped sub-apps, JSON / text / HTML responses and validation errors, driven by generated Request objects.
import { Hono } from "hono";
import { TrieRouter } from "hono/router/trie-router";
import { html } from "hono/html";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function build(router: any) {
  const app = router ? new Hono({ router }) : new Hono(); let seen = 0;
  app.use("*", async (c, next) => { seen++; await next(); c.header("x-seen", String(seen)); });
  app.use("/api/*", async (c, next) => { if (c.req.header("authorization") !== "Bearer ok") return c.json({ error: "unauthorized" }, 401); await next(); });
  app.get("/", c => c.text("home"));
  app.get("/users/:id{[0-9]+}", c => c.json({ id: Number(c.req.param("id")), q: c.req.query("q") ?? null, tags: c.req.queries("tag") ?? [] }));
  app.get("/users/:id/posts/:post?", c => c.json(c.req.param()));
  app.get("/files/*", c => c.text("file:" + c.req.path.slice(7)));
  app.get("/page/:name", c => c.html(html`<!doctype html><h1>${c.req.param("name")}</h1><p>${"<b>&</b>"}</p>`));
  app.post("/api/items", async c => { const b: any = await c.req.json(); if (typeof b.name != "string") return c.json({ error: "name" }, 400); return c.json({ ok: true, name: b.name.toUpperCase(), n: (b.list || []).length }, 201); });
  app.put("/api/items/:id", async c => { const t = await c.req.text(); return c.text(c.req.param("id") + ":" + t.length, 200, { "x-len": String(t.length) }); });
  app.delete("/api/items/:id", c => c.body(null, 204));
  const sub = new Hono(); sub.get("/", c => c.text("list")); sub.get("/:slug", c => c.redirect("/page/" + c.req.param("slug"), 302)); sub.all("/any/*", c => c.text(c.req.method)); app.route("/blog", sub);
  for (let i = 0; i < 40; i++) app.get("/r" + i + "/:a/x" + i, c => c.text("r" + i + c.req.param("a")));
  app.notFound(c => c.text("nope:" + c.req.path, 404)); app.onError((e, c) => c.text("err:" + (e as Error).message, 500)); app.get("/boom", () => { throw new Error("boom"); });
  return app;
}
const apps = [build(null), build(new TrieRouter())];
function req(i: number): Request { const k = rnd(13), base = "http://localhost"; const auth = { authorization: rnd(5) == 0 ? "Bearer no" : "Bearer ok" }; switch (k) { case 0: return new Request(base + "/"); case 1: return new Request(base + "/users/" + rnd(1e5) + "?q=" + word() + "&tag=" + word() + "&tag=" + word()); case 2: return new Request(base + "/users/" + word() + "/posts" + (rnd(2) ? "/" + rnd(99) : "")); case 3: return new Request(base + "/files/" + word() + "/" + word() + ".txt"); case 4: return new Request(base + "/page/" + word() + "%20" + word()); case 5: return new Request(base + "/api/items", { method: "POST", headers: { ...auth, "content-type": "application/json" }, body: JSON.stringify(rnd(6) == 0 ? { nope: 1 } : { name: word(), list: [1, 2, i] }) }); case 6: return new Request(base + "/api/items/" + rnd(999), { method: "PUT", headers: auth, body: word().repeat(1 + rnd(20)) }); case 7: return new Request(base + "/api/items/" + rnd(999), { method: "DELETE", headers: auth }); case 8: return new Request(base + "/blog" + (rnd(2) ? "/" + word() : "")); case 9: return new Request(base + "/blog/any/" + word(), { method: ["PATCH", "POST", "GET"][rnd(3)] }); case 10: return new Request(base + "/r" + rnd(40) + "/" + word() + "/x" + rnd(40)); case 11: return new Request(base + "/boom"); default: return new Request(base + "/" + word() + "/" + word()); } }
let h = 239, bytes = 0; const status: Record<number, number> = {};
for (let i = 0; i < 27000; i++) {
  const r = req(i), res = await apps[i & 1].fetch(r), body = await res.text();
  status[res.status] = (status[res.status] || 0) + 1; bytes += body.length;
  h = hash(h, res.status + ":" + (res.headers.get("content-type") || "") + ":" + (res.headers.get("location") || "") + ":" + (res.headers.get("x-len") || "") + ":" + body);
}
console.log("status", JSON.stringify(status), "bytes", bytes, "hash", h);
