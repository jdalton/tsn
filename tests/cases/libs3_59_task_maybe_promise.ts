// The user-written `(o) => R | PromiseLike<R>` (p-queue's Task): what is passed in can be an async function (returning a Promise) or an ordinary function (returning the value)
type Task<R> = (o: number) => R | PromiseLike<R>;
const log: string[] = [];
async function run<R>(name: string, f: Task<R>): Promise<Awaited<R>> {
  const p = Promise.race([new Promise<never>(() => {}), (async () => f(1))()]);
  const v = await p;
  log.push(name + " done");
  return v;
}
async function direct<R>(f: Task<R>): Promise<R> {
  const r = await f(2);
  return r as R;
}
async function viaLet<R>(f: Task<R>, sync: boolean): Promise<Awaited<R>> {
  let operation;
  if (sync) {
    try {
      operation = f(3);
    } catch (e) {
      operation = Promise.reject(e);
    }
  } else {
    operation = Promise.race([new Promise<never>(() => {}), (async () => f(4))()]);
  }
  const result = await operation;
  return result as Awaited<R>;
}
async function main() {
  const a = run("a", async (o) => o + 1);
  const b = run("b", (o) => "s" + o);
  const c = run("c", async (o) => ({ n: o, tag: "obj" }));
  Promise.resolve().then(() => log.push("t1")).then(() => log.push("t2")).then(() => log.push("t3")).then(() => log.push("t4"));
  console.log(await a, await b, JSON.stringify(await c));
  console.log(await direct(async (o) => o * 10), JSON.stringify(await direct((o) => [o, o])));
  console.log(await viaLet(async (o) => "a" + o, true), await viaLet((o) => o * 2, false), await viaLet((o) => o * 3, true));
  // An async function that only throws: R is inferred as never, and Task<never> simplifies to PromiseLike<never>
  try {
    await run("t", async () => { throw new Error("thrown"); });
  } catch (e) {
    console.log("caught", (e as Error).message);
  }
  console.log(log.join(","));
}
main();
