export {};

// A non-suspending async call must execute its body synchronously, but report a
// throw as rejection. Resolving a returned thenable adds its own microtask.
const log: string[] = [];
function make(x: number) {
  return async function (this: { n: number }, y: number) {
    log.push("call " + y);
    if (y < 0) throw new Error("negative");
    return this.n + x + y;
  };
}

async function adopt() {
  return { then(done: (value: number) => void) { log.push("thenable"); done(4); done(5); } };
}

async function main() {
  const obj = { n: 1, run: make(2) };
  const failed = obj.run(-1).catch(e => { log.push(e.message); return 0; });
  const a = obj.run(3);
  let resolve!: (value: number) => void;
  const pending = new Promise<number>(done => { resolve = done; });
  const all = Promise.all([pending, a, failed, adopt(), a]);
  all.then(values => log.push(values.join("/")));
  queueMicrotask(() => { log.push("ready"); resolve(8); });
  log.push("sync");
  await all;
  console.log(log.join(" "));
  try {
    await Promise.all([Promise.resolve(2), Promise.reject("first"), Promise.reject("last")]);
  } catch (e) {
    console.log("reject", e);
  }

  // Custom then methods must receive real, idempotent handlers.
  const custom = Promise.resolve(0);
  Object.defineProperty(custom, "then", {
    get() {
      console.log("getter");
      return (ok: (x: number) => void) => { ok(7); ok(8); };
    }
  });
  const sub = class Sub<T> extends Promise<T> {};
  console.log((await Promise.all([custom, sub.resolve(9), Promise.resolve(3)])).join("/"));

  const many = Array.from({ length: 12000 }, (_, i) => Promise.resolve(i));
  const result = await Promise.all(many);
  console.log(result.length, result[0], result[11999]);
}
main();
