function later(f: (x: number, y: string) => void, x: number, y: string) { process.nextTick(f, x, y); }
console.log("start");
Promise.resolve().then(() => {
  console.log("p1");
  process.nextTick(() => console.log("tick from promise"));
  Promise.resolve().then(() => console.log("p2"));
});
queueMicrotask(() => console.log("qm"));
later((x, y) => console.log("tick", x, y), 1, "s");
process.nextTick(() => {
  console.log("t2");
  process.nextTick(() => console.log("t3 nested"));
  Promise.resolve().then(() => console.log("p from tick"));
});
setTimeout(() => {
  console.log("timeout");
  Promise.resolve().then(() => console.log("p in timeout"));
  process.nextTick(() => console.log("tick in timeout"));
}, 0);
const o = { n: 5 };
process.nextTick((a: { n: number }, b?: string) => console.log("obj", a.n, b === undefined), o);
console.log("end");
