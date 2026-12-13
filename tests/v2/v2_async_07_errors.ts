export {};
// errors through promise chains and awaits, try/finally around await, late handlers
async function step(n: number): Promise<number> {
  await null;
  if (n === 3) throw new Error("step " + n + " failed");
  return n;
}
async function run(): Promise<string> {
  const done: number[] = [];
  try {
    for (let i = 1; i <= 5; i++) {
      try {
        done.push(await step(i));
      } finally {
        console.log("finally after step", i);
      }
    }
  } catch (e: any) {
    console.log("run caught:", e.message, "done:", done.join(","));
    return "partial";
  }
  return "complete";
}
run().then((r) => console.log("run ->", r));
Promise.resolve(1)
  .then((v) => { throw new TypeError("then threw " + v); })
  .then(() => console.log("skipped"), (e: any) => { console.log("second arg handler:", e.name, e.message); return 7; })
  .then((v) => console.log("recovered with", v));
// a rejection handled after a few ticks (before the rejection check) is not reported
const late = Promise.reject(new Error("late"));
Promise.resolve().then(() => late.catch((e: any) => console.log("late handler:", e.message)));
// await a rejected promise inside nested async calls
async function inner(): Promise<never> {
  throw new RangeError("inner failure");
}
async function middle(): Promise<number> {
  return await inner();
}
async function top(): Promise<void> {
  try {
    await middle();
  } catch (e: any) {
    console.log("top caught", e.name, e.message, e instanceof RangeError);
  }
}
top();
// finally that throws replaces the rejection
Promise.reject(new Error("original"))
  .finally(() => { throw new Error("from finally"); })
  .catch((e: any) => console.log("finally replaced:", e.message));
// async arrow and async function expression
const arrow = async (x: number) => x * 2;
const expr = async function named(x: number) { return (await arrow(x)) + 1; };
expr(20).then((v) => console.log("arrow/expr", v));
