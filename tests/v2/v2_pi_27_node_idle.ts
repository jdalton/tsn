export {};
// a program that waits gives memory back (rt/tsn2_gc_idle.h): what it still uses is as it was, timers are on time, input wakes it
import { spawn } from "node:child_process";
const keep: { id: number; text: string; list: number[] }[] = [];
function work(n: number) {
  for (let i = 0; i < n; i++) {
    const o = { id: i, text: "text " + i, list: [i, i + 1, i + 2] };
    if (i % 100 === 0) keep.push(o);
  }
}
const check = () => {
  let bad = 0;
  keep.forEach((o, j) => { const i = (j * 100) % 15000; if (o.id !== i || o.text !== "text " + i || o.list[2] !== i + 2) bad++; });
  return keep.length + " kept, " + bad + " wrong";
};
for (let round = 0; round < 3; round++) {
  work(15000);
  const t0 = Date.now();
  // (a child keeps the loop waiting for an event, not only for a timer)
  const child = spawn("sleep", ["0.7"]);
  const code = await new Promise((r) => child.on("exit", r));
  const t1 = Date.now();
  await new Promise((r) => setTimeout(r, 600));
  const t2 = Date.now();
  console.log(round, code, t1 - t0 >= 690, t2 - t1 >= 599 && t2 - t1 < 5000, check());
}
