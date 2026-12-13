// eventemitter3: an event bus under load: many event names, listeners added / removed / once, contexts, different argument
// counts, listeners that emit and unsubscribe during emit, listener counts and name listings.
import EventEmitter from "eventemitter3";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
class Counter { n = 0; sum = 0; on(a?: number, b?: number): void { this.n++; this.sum += (a ?? 0) + (b ?? 0); } }
const bus = new EventEmitter();
const names: string[] = []; for (let i = 0; i < 40; i++) names.push(word() + ":" + i);
const sym = Symbol("tick");
const counters: Counter[] = []; for (let i = 0; i < 8; i++) counters.push(new Counter());
let h = 34, calls = 0, emitted = 0, onceCalls = 0, chained = 0;
const handlers: ((...a: any[]) => void)[] = [];
for (let i = 0; i < 16; i++) handlers.push(i % 4 == 0 ? (a: number) => { calls += a & 1; } : i % 4 == 1 ? (a: number, b: number, c: number) => { calls += (a + b + c) & 3; } : i % 4 == 2 ? (...xs: number[]) => { calls += xs.length; } : function (this: any, a: number) { calls += this ? 1 : 0; });
bus.on("chain", (d: number) => { chained++; if (d > 0) bus.emit("chain", d - 1); });
bus.on(sym, function tick(n: number) { if (n % 1000 == 0) bus.off(sym, tick); calls++; });
for (let i = 0; i < 1600000; i++) {
  const name = names[rnd(names.length)];
  switch (rnd(12)) {
    case 0: bus.on(name, handlers[rnd(16)]); break;
    case 1: bus.on(name, counters[rnd(8)].on, counters[rnd(8)]); break;
    case 2: bus.once(name, () => { onceCalls++; }); break;
    case 3: bus.off(name, handlers[rnd(16)]); break;
    case 4: if (rnd(20) == 0) bus.removeAllListeners(name); else bus.removeListener(name, counters[rnd(8)].on, counters[rnd(8)]); break;
    case 5: if (bus.emit(name)) emitted++; break;
    case 6: if (bus.emit(name, i, i + 1, i + 2, i + 3, i + 4, i + 5)) emitted++; break;
    case 7: if (i % 50 == 0) { bus.emit("chain", 20); h = hash(h, bus.eventNames().length + ":" + bus.listenerCount(name) + ":" + bus.listeners(name).length); bus.emit(sym, i); if (bus.listenerCount(sym) == 0) bus.on(sym, () => { calls += 2; }); } break;
    default: if (bus.emit(name, i, rnd(100), 3)) emitted++;
  }
}
let cs = 0; for (const c of counters) cs += c.n * 3 + c.sum % 1000;
console.log("calls", calls, "emitted", emitted, "once", onceCalls, "chained", chained, "counters", cs, "names", bus.eventNames().length, "hash", h);
