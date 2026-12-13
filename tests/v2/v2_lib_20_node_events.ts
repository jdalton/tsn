export {};
// web platform event globals: Event, CustomEvent, EventTarget, DOMException, AbortController, AbortSignal

// EventTarget / Event
const et = new EventTarget();
const seen: string[] = [];
const h = (e: Event) => { seen.push(e.type + ":" + (e.target === et) + ":" + e.eventPhase); };
et.addEventListener("ping", h);
et.addEventListener("ping", h); // duplicate: ignored
et.addEventListener("ping", { handleEvent(e: Event) { seen.push("obj " + e.type); } });
et.addEventListener("ping", () => seen.push("once"), { once: true });
console.log(et.dispatchEvent(new Event("ping")), seen.join(" "));
seen.length = 0;
et.dispatchEvent(new Event("ping"));
console.log(seen.join(" "));
et.removeEventListener("ping", h);
seen.length = 0;
et.dispatchEvent(new Event("ping"));
console.log(seen.join(" "));

const ev = new Event("x", { cancelable: true });
console.log(ev.type, ev.bubbles, ev.cancelable, ev.defaultPrevented, ev.isTrusted, ev.eventPhase, typeof ev.timeStamp);
const t2 = new EventTarget();
t2.addEventListener("x", (e) => e.preventDefault());
console.log(t2.dispatchEvent(ev), ev.defaultPrevented, ev.returnValue, ev.target === t2, ev.currentTarget);
const nc = new Event("x");
t2.dispatchEvent(nc);
console.log(nc.defaultPrevented);
// stopImmediatePropagation
const t3 = new EventTarget();
const order: number[] = [];
t3.addEventListener("s", (e) => { order.push(1); e.stopImmediatePropagation(); });
t3.addEventListener("s", () => order.push(2));
t3.dispatchEvent(new Event("s"));
console.log(order, Event.NONE, Event.AT_TARGET);
const ce = new CustomEvent("c", { detail: { n: 42 } });
console.log(ce.detail.n, ce instanceof Event, ce.type, new CustomEvent("d").detail);
try { (new EventTarget() as any).dispatchEvent({ type: "fake" }); } catch (e) { console.log((e as any).code); }
try { new (Event as any)(); } catch (e) { console.log((e as Error).name, (e as any).code, (e as Error).message); }

// DOMException
const d = new DOMException("gone", "NotFoundError");
console.log(d.name, d.message, d.code, d instanceof Error, d instanceof DOMException, String(d));
const d2 = new DOMException("plain");
console.log(d2.name, d2.code, DOMException.ABORT_ERR, new (DOMException as any)("m", { name: "AbortError", cause: 7 }).cause);

// AbortController / AbortSignal
const ac = new AbortController();
const sig = ac.signal;
const log: string[] = [];
sig.addEventListener("abort", (e) => log.push("listener " + e.type));
sig.onabort = () => log.push("onabort");
console.log(sig.aborted, sig.reason);
ac.abort();
ac.abort("again"); // no effect
console.log(sig.aborted, (sig.reason as DOMException).name, (sig.reason as DOMException).message, log.join(", "));
try { sig.throwIfAborted(); } catch (e) { console.log("thrown", (e as DOMException).name); }
const ac2 = new AbortController();
ac2.abort(new Error("why"));
console.log((ac2.signal.reason as Error).message);
const pre = AbortSignal.abort("r0");
console.log(pre.aborted, pre.reason);
try { new (AbortSignal as any)(); } catch (e) { console.log((e as Error).name, (e as any).code); }
const a1 = new AbortController(), a2 = new AbortController();
const any = AbortSignal.any([a1.signal, a2.signal]);
a2.abort("second");
console.log(any.aborted, any.reason);
// a listener removed through { signal }
const t4 = new EventTarget();
const ac3 = new AbortController();
let hits = 0;
t4.addEventListener("h", () => hits++, { signal: ac3.signal });
t4.dispatchEvent(new Event("h"));
ac3.abort();
t4.dispatchEvent(new Event("h"));
console.log(hits);
// feature checks
console.log(typeof AbortController, typeof EventTarget, typeof DOMException);
const ts = AbortSignal.timeout(10);
ts.addEventListener("abort", () => console.log("timeout", ts.aborted, (ts.reason as DOMException).name));
setTimeout(() => console.log("after timeout"), 50);
const shown = new AbortController();
console.log(shown, new EventTarget());
shown.abort();
console.log(shown.signal);
