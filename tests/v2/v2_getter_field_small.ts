export {};
class Reading {
  field: any = 3;
  get value() { return this.field; }
}
const a = new Reading();
const b = new Reading();
b.field = 7;
const log: string[] = [];
for (let i=0; i<10; i++) {
  const x = i & 1 ? a : b;
  if (i === 3) a.field = 19;
  if (i === 4) b.field = "short";
  if (i === 6) b.field = 8;
  if (i === 7) Object.defineProperty(a, "field", {get() { return 81; }});
  if (i === 8) Object.defineProperty(b, "value", {value: 93});
  log.push(String(x.value));
}
console.log(log.join(","));
class Counter {
  field = 1;
  get value() { return this.field++; }
}
const c = new Counter();
for (let i=0; i<5; i++) console.log(c.value);
