// Top-level await: the entry file's top-level statements suspend at await, while timers and Promise callbacks still interleave as usual
import { delay, ready } from "./util.ts";
console.log("main sees", ready);

let log: string[] = [];
setTimeout(() => log.push("timer0"), 0);
Promise.resolve().then(() => log.push("micro"));
log.push("start");
const a = await delay(5, "a");
log.push("got " + a);
console.log(log.join(","));

let total = 0;
for (let i = 0; i < 3; i++) {
  const k = i * 10;
  total += Number(await Promise.resolve(k + 1));
  console.log("loop", i, k, total);
}

function helper(x: number): number {
  return x * 2 + total;
}
class Box {
  v: number;
  constructor(v: number) { this.v = v; }
  twice(): number { return this.v * 2; }
}
const b = new Box(await Promise.resolve(21));
console.log(helper(1), b.twice());

try {
  await Promise.reject(new Error("boom"));
} catch (e) {
  console.log("caught", (e as Error).message);
}

const results = await Promise.all([delay(3, "x"), delay(1, "y")]);
console.log(results.join("+"));
if (total > 5) {
  const s = await delay(1, "late");
  console.log(s, log.length);
}
console.log("end");
