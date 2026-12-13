export {};
// events.addAbortListener: runs although an earlier listener stops the event; once; removable; late on an aborted signal.
import { EventEmitter, addAbortListener } from "node:events";

console.log((EventEmitter as unknown as Record<string, unknown>).addAbortListener === addAbortListener, addAbortListener.length);

const c = new AbortController();
c.signal.addEventListener("abort", (e) => { console.log("first"); e.stopImmediatePropagation(); });
c.signal.addEventListener("abort", () => console.log("never"));
const d1 = addAbortListener(c.signal, (e) => console.log("one", e.type));
const d2 = addAbortListener(c.signal, () => console.log("removed, never"));
addAbortListener(c.signal, () => console.log("two"));
console.log(Object.getPrototypeOf(d2), typeof d2[Symbol.dispose]);
d2[Symbol.dispose]();
c.abort();
c.signal.dispatchEvent(new Event("abort"));
d1[Symbol.dispose]();

const late = addAbortListener(c.signal, (...a: unknown[]) => console.log("late", a.length));
late[Symbol.dispose]();
console.log("sync");
queueMicrotask(() => console.log("microtask after"));

function show(f: () => unknown): void {
  try { f(); console.log("no error"); } catch (e) { const x = e as Error & { code?: string }; console.log(x.name, x.code, x.message); }
}
const bad = addAbortListener as (a: unknown, b: unknown) => unknown;
show(() => bad(undefined, () => {}));
show(() => bad(null, () => {}));
show(() => bad({}, () => {}));
show(() => bad(c.signal, undefined));
show(() => bad(c.signal, {}));
