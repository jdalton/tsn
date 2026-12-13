// util.promisify / util.callbackify (v2 built-in module node:util)
import util, { promisify, callbackify, inspect } from "node:util";

function addLater(a: number, b: number, cb: (err: Error | null, sum?: number) => void): void {
  setTimeout(() => (a < 0 ? cb(new RangeError("negative")) : cb(null, a + b)), 1);
}
async function twice(x: number): Promise<number> {
  if (x === 0) throw null;
  if (x < 0) throw new Error("bad " + x);
  return x * 2;
}
function withCustom(cb: () => void): void { cb(); }
(withCustom as unknown as Record<symbol, unknown>)[promisify.custom] = () => Promise.resolve("custom!");

async function main(): Promise<void> {
  const p = promisify(addLater);
  console.log(await p(2, 3), p.name, typeof util.promisify.custom, promisify.custom === Symbol.for("nodejs.util.promisify.custom"));
  try {
    await p(-1, 1);
  } catch (e) {
    console.log("rejected", (e as Error).name, (e as Error).message);
  }
  console.log(await promisify(withCustom)());
  const c = callbackify(twice);
  console.log(c.name, inspect(c));
  c(21, (err: unknown, v: unknown) => console.log("cb", err, v));
  c(-1, (err: unknown) => console.log("cb err", (err as Error).message));
  c(0, (err: unknown) => {
    const e = err as Error & { code?: string; reason?: unknown };
    console.log("falsy", e.code, e.message, e.reason);
  });
  try {
    promisify(42 as unknown as () => void);
  } catch (e) {
    const err = e as Error & { code?: string };
    console.log(err.code, err.message);
  }
  try {
    (c as unknown as (x: number) => void)(1);
  } catch (e) {
    const err = e as Error & { code?: string };
    console.log(err.code, err.message);
  }
}
main();
