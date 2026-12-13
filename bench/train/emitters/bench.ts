// eventemitter2 + nanoevents: emit generated events through wildcard / namespaced listeners (on, once, many, prepend, onAny,
// off, listeners, emitAsync-free paths) and through nanoevents' minimal emitter with unbind functions.
import EE2pkg from "eventemitter2";
import { createNanoEvents } from "nanoevents";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const EventEmitter2 = (EE2pkg as any).EventEmitter2 ?? EE2pkg;
const em = new EventEmitter2({ wildcard: true, delimiter: ".", maxListeners: 50, verboseMemoryLeak: false });
const nano = createNanoEvents<any>();
let acc = 0, h = 118, anyc = 0;
const areas = ["user", "order", "cart", "admin"], verbs = ["created", "updated", "deleted", "viewed"], subs = ["ok", "failed"];
em.on("user.*", function (this: any, v: number) { acc += v; h = (Math.imul(h, 31) + this.event.length) | 0; });
em.on("*.created", (v: number) => { acc += v * 2; }); em.on("order.**", (v: number) => { acc += v & 3; }); em.on("*.*.failed", (v: number, w: string) => { acc += w.length; });
em.on(["cart", "updated"], (v: number) => { acc -= v; }); em.prependListener("admin.deleted", () => { acc += 100; }); em.many("cart.viewed", 500, () => { acc += 7; }); em.onAny((ev: any, v: number) => { anyc++; if (v == 13) h = hash(h, Array.isArray(ev) ? ev.join(".") : ev); });
const unbinds: (() => void)[] = []; for (const a of areas) unbinds.push(nano.on(a, (v: number, w: string) => { acc += v + w.length; }));
nano.on("tick", (i: number) => { acc ^= i; });
for (let i = 0; i < 500000; i++) {
  const a = areas[rnd(4)], v = verbs[rnd(4)], n = rnd(100);
  const name = rnd(5) == 0 ? a + "." + v + "." + subs[rnd(2)] : a + "." + v;
  if (em.emit(name, n, word())) acc++;
  nano.emit(a, n, v); if (i % 4 == 0) nano.emit("tick", i);
  if (i % 1000 == 0) { const once = "tmp." + (i / 1000); em.once(once, (x: number) => { acc += x; }); em.emit(once, 5); em.emit(once, 5); const f = () => { acc += 1; }; em.on("user.viewed", f); em.emit("user.viewed", 1, "x"); em.off("user.viewed", f); h = hash(h, em.listeners("user.viewed").length + ":" + em.listenerCount("*.created") + ":" + em.eventNames().length);
    if (i % 30000 == 0 && unbinds.length) { unbinds.pop()!(); const u = nano.on("extra" + i, () => {}); u(); } }
}
em.removeAllListeners("order.**"); em.offAny(); em.emit("order.created", 1, "z");
console.log("acc", acc, "any", anyc, "hash", h, em.hasListeners("user.created"), Object.keys(nano.events).length);
