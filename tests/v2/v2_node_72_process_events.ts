import { EventEmitter, once, addAbortListener } from "node:events";
import * as events from "node:events";
import * as util from "node:util";
const m = process.memoryUsage();
console.log(Object.keys(m), Object.values(m).every((x) => Number.isInteger(x) && x >= 0), m.rss > 1e6, process.memoryUsage.rss() > 1e6);
console.log(Object.keys(process.resourceUsage()), process.resourceUsage().maxRSS > 1000);
const c0 = process.cpuUsage();
for (let i = 0, s = ""; i < 100000; i++) s = String(i);
const c1 = process.cpuUsage(c0);
console.log(Object.keys(c1), c1.user >= 0 && c1.system >= 0, typeof process.constrainedMemory(), process.availableMemory() > 1e6);
const t = process.hrtime.bigint();
console.log(typeof t, process.hrtime.bigint() >= t);
const old = process.umask(0o22);
console.log(process.umask().toString(8), process.umask("077").toString(8), process.umask(old).toString(8), process.umask() === old);
for (const x of ["9", 1.5, -1, {}] as any[]) try { process.umask(x); } catch (e: any) { console.log(e.name, e.code, e.message); }
for (const x of [5, {}, { user: 1 }, { user: -1, system: 2 }] as any[]) try { process.cpuUsage(x); console.log("ok"); } catch (e: any) { console.log(e.name, e.code, e.message); }

function Base(this: any) {}
Base.prototype.hi = function () { return "hi"; };
function Sub(this: any) {}
util.inherits(Sub as any, Base as any);
console.log(new (Sub as any)().hi(), (Sub as any).super_ === Base, Object.keys(Sub), new (Sub as any)() instanceof (Base as any));
try { util.inherits(Sub as any, undefined as any); } catch (e: any) { console.log(e.code, e.message); }

const main = async (): Promise<void> => {
  const em = new EventEmitter();
  const ac = new AbortController();
  const p = once(em, "x", { signal: ac.signal });
  console.log(em.listenerCount("x"), em.listenerCount("error"));
  ac.abort("why");
  await p.catch((e: any) => console.log(e.name, e.code, e.message, e.cause, em.listenerCount("x"), em.listenerCount("error")));
  await once(em, "x", { signal: ac.signal }).catch((e: any) => console.log(e.name, e.cause));
  await once(em, "x", { signal: 5 as any }).catch((e: any) => console.log(e.code, e.message));
  await once(em, "x", 5 as any).catch((e: any) => console.log(e.code, e.message));
  await once({} as any, "x").catch((e: any) => console.log(e.code, e.message));
  const live = new AbortController();
  const q = once(em, "x", { signal: live.signal });
  em.emit("x", 1, 2);
  console.log(await q, em.listenerCount("error"));
  const et = new EventTarget();
  const r = once(et as any, "ev");
  et.dispatchEvent(new Event("ev"));
  console.log(((await r)[0] as Event).type);
  const f = once(em, "error");
  em.emit("error", new Error("as a value"));
  console.log((await f)[0].message);
  const g = once(em, "never");
  em.emit("error", new Error("rejects"));
  await g.catch((e) => console.log(e.message, em.listenerCount("never")));
  // the ticks it takes
  const order: string[] = [];
  const h = once(em, "t").then(() => order.push("once"));
  em.emit("t");
  let chain = Promise.resolve();
  for (let i = 0; i < 5; i++) chain = chain.then(() => { order.push("t" + i); });
  await h;
  await chain;
  console.log(order.join());
  const b = new AbortController();
  const d = addAbortListener(b.signal, () => console.log("not called"));
  d[Symbol.dispose]();
  addAbortListener(b.signal, () => console.log("aborted"));
  b.abort();
  addAbortListener(b.signal, () => console.log("already aborted"));
  console.log(typeof (events as any).addAbortListener);
  try { addAbortListener(undefined as any, () => {}); } catch (e: any) { console.log(e.code, e.message); }
  await null;
};
main();
