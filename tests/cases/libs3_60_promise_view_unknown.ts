// A Promise<string> passed to a position expecting Promise<unknown> (view: ordering is the same as the same Promise); ?.then / ?.catch on a Promise in an optional field (p-queue)
type W = { promise?: Promise<unknown>; n?: number };
const log: string[] = [];
async function work(): Promise<string> { return "v"; }
async function main() {
  const w: W = {};
  const p = work();
  w.promise = p;
  p.then((x) => log.push("typed " + x));
  w.promise?.then((x) => log.push("view " + typeof x + " " + String(x)));
  p.then(() => log.push("typed2"));
  const r = Promise.reject(new Error("e"));
  const w2: W = { promise: r };
  w2.promise?.catch(() => undefined);
  Promise.resolve().then(() => log.push("m1")).then(() => log.push("m2"));
  console.log(String(await w.promise));
  await null;
  const w3: W = {};
  console.log(w3.promise?.catch(() => 1) === undefined);
  console.log(log.join(","));
}
main();
