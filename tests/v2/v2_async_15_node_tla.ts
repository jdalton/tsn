// top-level await in the entry module: ordering against ticks / microtasks / timers, loops, try/catch, closures, exports
export {};
console.log("start");
setTimeout(() => console.log("timeout 0"), 0);
Promise.resolve().then(() => console.log("micro 1"));
queueMicrotask(() => console.log("micro 2"));
process.nextTick(() => console.log("tick"));
const v = await Promise.resolve(41);
console.log("after first await", v + 1);
let total = 0;
function add(n: number): void { total += n; }
for (let i = 0; i < 3; i++) {
  add(await new Promise<number>((r) => setTimeout(() => r(i * 10), 5)));
  console.log("loop", i, total);
}
try {
  await Promise.reject(new Error("caught at top"));
} catch (e) {
  console.log("caught", (e as Error).message);
}
const fns: (() => number)[] = [];
for (let i = 0; i < 3; i++) { await null; fns.push(() => i * total); }
console.log(fns.map((f) => f()).join(","));
export const late = await (async () => "late value")();
console.log(late);
