// v8n: fluent validation chains (types, strings, numbers, schemas, some / every, not, optional) checked with test() and
// testAll() over generated records.
import v8n from "v8n";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
const user = v8n().schema({
  name: v8n().string().minLength(3).maxLength(12).not.null(),
  age: v8n().number().integer().between(0, 120),
  email: v8n().string().pattern(/^[a-z]+@[a-z]+\.(com|org)$/),
  tags: v8n().array().every.string().every.minLength(2),
  role: v8n().passesAnyOf(v8n().exact("admin"), v8n().exact("user"), v8n().exact("guest")),
  nick: v8n().optional(v8n().string().lowercase()),
});
const chains = [v8n().string().first("a"), v8n().number().positive().even(), v8n().array().some.number().length(2, 5), v8n().not.empty().last("z"), v8n().numeric().greaterThan(10), v8n().string().includes("ta").not.uppercase(), v8n().boolean().not.equal(false), v8n().object()];
function rec(): any { return { name: rnd(10) == 0 ? null : word() + (rnd(3) == 0 ? word() : ""), age: rnd(8) == 0 ? -rnd(5) : rnd(130) + (rnd(10) == 0 ? 0.5 : 0), email: rnd(6) == 0 ? word() : word() + "@" + word() + (rnd(2) ? ".com" : ".net"), tags: Array.from({ length: rnd(4) }, () => (rnd(8) == 0 ? rnd(9) : word().slice(0, 1 + rnd(4)))), role: ["admin", "user", "guest", "root"][rnd(4)], nick: rnd(3) == 0 ? undefined : rnd(2) ? word() : word().toUpperCase() }; }
function anyVal(): any { switch (rnd(7)) { case 0: return rnd(100); case 1: return word(); case 2: return [rnd(9), word(), rnd(9)].slice(0, rnd(4)); case 3: return rnd(2) == 0; case 4: return String(rnd(30)); case 5: return {}; default: return "z" + word() + "z"; } }
let ok = 0, h = 43;
for (let i = 0; i < 30000; i++) {
  const r = rec(); const t = user.test(r); if (t) ok++;
  const errs = user.testAll(r); h = hash(h, errs.map((e: any) => e.rule.name + ":" + (e.target ?? "")).join(","));
  const v = anyVal(); for (let c = 0; c < chains.length; c++) h = (h * 3 + (chains[c].test(v) ? c : 0)) | 0;
  if (i % 3000 == 0) console.log(JSON.stringify(r), t, errs.length);
}
try { v8n().string().check(5); } catch (e: any) { console.log("check:", e.rule.name, e.value); }
console.log("ok", ok, "hash", h);
