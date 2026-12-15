export {};
import { AsyncLocalStorage } from "node:async_hooks";

const store = new AsyncLocalStorage<string>();
const log: string[] = [];
function note(s: string) { log.push(s + "/" + (store.getStore() ?? "-")); }
function source() {
  let resolve!: (v: object) => void, reject!: (e: unknown) => void;
  const src = new Promise<object>((ok, fail) => { resolve = ok; reject = fail; });
  return { src, resolve, reject };
}
function adopt(src: Promise<object>) { return new Promise<object>(ok => ok(src)); }

async function main() {
  // Register each sole adopter before the first store.run, while there is no async context.
  // Wait for the adoption jobs before adding any other observers to the sources.
  const value = { get then() { note("get"); return undefined; } };
  const single = source(), repeated = source(), watched = source(), shared = source(), bad = source();
  const one = adopt(single.src).catch(e => note("caught=" + e));
  const first = adopt(repeated.src).then(v => note("first=" + (v === value)));
  const outer = adopt(watched.src);
  const left = adopt(shared.src);
  const failed = adopt(bad.src).catch(reason => note("reject=" + (reason === value)));
  await 0;

  // The first all element restores the original reaction. The second appends to that list.
  const all = Promise.all([repeated.src, repeated.src]).then(xs => note("all=" + (xs[0] === value && xs[1] === value)));
  repeated.resolve(value);
  await Promise.all([first, all]);

  // A sole reaction must keep its own turn, repeat the lookup and propagate the exception.
  let reads = 0;
  const tricky = { get then() { note("read" + ++reads); if (reads === 2) throw "second"; return undefined; } };
  Promise.resolve().then(() => note("before"));
  store.run("sender", () => single.resolve(tricky));
  queueMicrotask(() => note("after"));
  await one;

  // An await frame and a second adopter each restore a first reaction with a different context.
  const watcher = store.run("watch", async () => note("await=" + ((await watched.src) === value)));
  store.run("send", () => watched.resolve(value));
  await Promise.all([outer, watcher]);

  const right = store.run("right", () => adopt(shared.src));
  await 0;
  shared.resolve(value);
  await Promise.all([left, right]);
  await store.run("late", () => adopt(shared.src));

  bad.reject(value);
  queueMicrotask(() => note("marker"));
  await failed;
  console.log(log.join(" "));
}
main();
