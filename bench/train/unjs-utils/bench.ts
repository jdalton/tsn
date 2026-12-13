// pathe + defu + ohash + hookable + serialize-javascript: path arithmetic on generated POSIX / Windows paths, deep defaults
// merging, stable object hashing and diffing, hook registries called in series and in parallel, and JS-literal serialization.
import { normalize, join, relative, dirname, basename, extname, parse, format, isAbsolute, resolve, normalizeString } from "pathe";
import { defu, createDefu, defuArrayFn } from "defu";
import { hash as ohash, isEqual, serialize as oserialize } from "ohash";
import { createHooks } from "hookable";
import serializeNs from "serialize-javascript";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const serializeJs: any = (serializeNs as any).default ?? serializeNs;
const seg = () => (rnd(8) == 0 ? ".." : rnd(9) == 0 ? "." : word() + (rnd(5) == 0 ? "." + ["ts", "tar.gz", "d.mts", "json"][rnd(4)] : ""));
const path = () => { let p = rnd(3) == 0 ? "/" : rnd(4) == 0 ? "C:\\" : ""; const n = 1 + rnd(6); for (let i = 0; i < n; i++) p += seg() + (i < n - 1 ? (p.startsWith("C:") && rnd(2) ? "\\" : "/") : rnd(6) == 0 ? "/" : ""); return p; };
function obj(d: number): any { const o: any = {}; const n = 1 + rnd(5); for (let i = 0; i < n; i++) { const k = words[rnd(8)]; o[k] = d < 3 && rnd(3) == 0 ? obj(d + 1) : rnd(5) == 0 ? [rnd(9), word()] : rnd(6) == 0 ? null : rnd(7) == 0 ? undefined : rnd(2) ? rnd(1000) : word(); } return o; }
const sumNumbers = createDefu((o: any, k: any, v: any) => { if (typeof o[k] == "number" && typeof v == "number") { o[k] += v; return true; } });
async function main() {
  let h = 198, acc = 0, calls = 0;
  const hooks = createHooks<any>(); hooks.hook("build:before", (ctx: any) => { ctx.n++; calls++; }); hooks.hook("build:before", async (ctx: any) => { await null; ctx.n *= 2; calls++; }); const off = hooks.hook("build:done", () => { calls += 10; }); hooks.addHooks({ build: { extra: (c: any) => { c.n += 3; } }, "render:html": (c: any) => { c.html = (c.html ?? "") + "<p>"; } }); hooks.hookOnce("build:done", () => { calls += 100; }); hooks.beforeEach(() => { calls++; });
  for (let i = 0; i < 9000; i++) {
    const a = path(), b = path(), n = normalize(a), pr = parse(n);
    let s = n + "|" + join(a, b) + "|" + relative("/" + a.replace(/^C:\\|^\//, ""), "/" + b.replace(/^C:\\|^\//, "")) + "|" + dirname(n) + "|" + basename(n, extname(n)) + "|" + extname(b) + "|" + format(pr) + "|" + isAbsolute(a) + "|" + resolve("/base/dir", a.replace(/^C:\\/, ""), b.replace(/^C:\\|^\//, "")) + "|" + normalizeString(a, !isAbsolute(a));
    const o1 = obj(0), o2 = obj(0), o3 = obj(1), m = defu(o1, o2, o3), m2 = sumNumbers({ ...o1 }, o2), m3 = defuArrayFn({ list: [1], x: 1 }, { list: (l: number[]) => l.concat(i), y: 2 });
    s += "|" + ohash(m) + "|" + isEqual(defu(o1, o2), defu(o1, o2, {})) + "|" + oserialize(m2).length + "|" + JSON.stringify(m3);
    if (i % 4 == 0) s += "|" + serializeJs({ o: o1, d: new Date(86400000 * i), re: /a+b/gi, m: new Map([[word(), o2]]), s: new Set([i, word()]), u: undefined, big: BigInt(i) * 12345678901n, inf: -Infinity, html: "</script><b>" + word(), url: new URL("https://example.com/" + word()) }, { space: i % 3, isJSON: false, unsafe: i % 16 == 0 });
    if (i % 10 == 0) { const ctx: any = { n: i }; await hooks.callHook("build:before", ctx); await hooks.callHookParallel("build:extra", ctx); hooks.callHookWith((hs: any[], args: any[]) => hs.forEach(f => f(...args)), "render:html", [ctx]); if (i % 1000 == 0) await hooks.callHook("build:done", ctx); if (i == 5000) off(); s += "|" + ctx.n + ctx.html; }
    acc += s.length; h = hash(h, s);
  }
  console.log("acc", acc, "calls", calls, "hash", h);
}
main();
