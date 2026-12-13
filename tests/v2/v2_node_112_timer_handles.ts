type Sched = (cb: () => void, ms: number) => { unref(): unknown };
function loop(schedule: Sched): void {
  const h = schedule(() => {}, 5);
  console.log(typeof h, h.unref() === h);
  clearInterval(h as ReturnType<typeof setInterval>);
}
loop(setInterval);
const t = setTimeout(() => console.log("never"), 10);
console.log(t.hasRef(), typeof t.refresh, typeof +t, Number.isInteger(+t), t.constructor.name);
clearTimeout(+t);
const i = setInterval(() => {}, 1000);
i.unref();
console.log(i.hasRef());
clearInterval(i);
const imm = setImmediate(() => console.log("immediate"));
console.log(imm.constructor.name, imm.hasRef());
setTimeout(() => process.exit(0), 30);
