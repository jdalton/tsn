// storeon: a store built from modules (counter, list, users) with @init / @changed / @dispatch handlers, events with
// payloads, and the change log.
import { createStoreon } from "storeon";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
const counter = (s: any) => { s.on("@init", () => ({ count: 0 })); s.on("inc", (st: any, by: number) => ({ count: st.count + by })); s.on("reset", () => ({ count: 0 })); };
const list = (s: any) => { s.on("@init", () => ({ items: [] as string[] })); s.on("push", (st: any, x: string) => ({ items: st.items.length > 50 ? [...st.items.slice(1), x] : [...st.items, x] })); s.on("noop", () => undefined); };
const users = (s: any) => { s.on("@init", () => ({ users: {} as any })); s.on("user", (st: any, u: any) => ({ users: { ...st.users, [u.name]: (st.users[u.name] || 0) + u.n } })); };
let changes = 0, dispatches = 0, h = 97;
const store = createStoreon<any, any>([counter, list, users, (s: any) => { s.on("@changed", (_st: any, diff: any) => { changes++; h = hash(h, Object.keys(diff).join()); }); s.on("@dispatch", () => { dispatches++; }); }]);
for (let i = 0; i < 300000; i++) {
  switch (rnd(6)) { case 0: case 1: store.dispatch("inc", rnd(10)); break; case 2: store.dispatch("push", word()); break; case 3: store.dispatch("user", { name: word(), n: rnd(5) }); break; case 4: store.dispatch("noop"); break; default: if (rnd(20) == 0) store.dispatch("reset"); }
  if (i % 30000 == 0) { const s = store.get(); console.log(i, s.count, s.items.length, s.items.slice(-3).join(","), Object.keys(s.users).length); }
}
const s = store.get();
console.log("count", s.count, "users", JSON.stringify(s.users));
console.log("changes", changes, "dispatches", dispatches, "hash", h);
