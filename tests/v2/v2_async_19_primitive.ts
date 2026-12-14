export {};
// Primitive await schedules one reaction, even with adjacent microtasks
// and an async context. Objects must still go through thenable assimilation.
import { AsyncLocalStorage } from "node:async_hooks";
const store = new AsyncLocalStorage<string>();
const log: string[] = [];
async function* values() {
  yield await "generator";
  yield await 1n;
}
async function check() {
  const symbol = Symbol("q");
  for (const x of [undefined, null, false, 1, -0, NaN, 2n, "text", symbol]) {
    queueMicrotask(() => log.push("before"));
    queueMicrotask(() => queueMicrotask(() => log.push("after")));
    const y = await x;
    log.push(String(store.getStore()), String(y), String(Object.is(x, y)));
  }
  const thenable = { get then() { log.push("get"); return (ok: (x: number) => void) => { log.push("call"); ok(7); }; } };
  log.push(String(await thenable));
  for await (const x of values()) log.push(String(x));
  console.log(log.join(" "));
}
store.run("task", check);
console.log("outside", store.getStore());
