export {};
class Cell {
  data: any = 8;
  get current() { return this.data; }
}
const a = new Cell(), b = new Cell();
b.data = 13;
const proto = Cell.prototype;
const orig = Object.getOwnPropertyDescriptor(proto, "current")!;
const log: string[] = [];
let hits = 0;
function read(x: Cell, count: number): any {
  let last: any;
  for (let j = 0; j < count; ++j) {
    try {
      last = x.current;
      log.push(String(last));
    } catch (e) {
      log.push((e as Error).message);
      if (process.argv[2] === "trace") console.log((e as Error).stack);
    }
  }
  return last;
}
read(a, 2);
read(b, 2);
a.data = -21;
read(a, 2);
// Same attributes. Replace the getter and re-enter the same read after restoring it.
Object.defineProperty(proto, "current", { configurable: true, get() {
  hits++;
  Object.defineProperty(proto, "current", orig);
  return read(b, 1) + 10;
}});
read(a, 2);
a.data = "short";
read(a, 1);
a.data = 3;
read(a, 1);
Object.defineProperty(proto, "current", { configurable: true, get() {
  hits++;
  throw new RangeError("outer");
}});
read(b, 2);
Object.defineProperty(proto, "current", orig);
read(b, 1);
Object.defineProperty(a, "data", { configurable: true, get() {
  hits++;
  if (hits % 2 === 0) throw new RangeError("inner");
  return 9;
}});
read(a, 3);
Object.defineProperty(a, "data", { configurable: true, writable: true, value: 17 });
read(a, 2);
const holder: any = {};
for (let i=0; i<35; ++i) holder["extra" + i] = i;
Object.defineProperty(holder, "current", orig);
Object.setPrototypeOf(a, holder);
read(a, 2);
Object.setPrototypeOf(a, proto);
for (let i=0; i<50; ++i) (a as any)["other" + i] = i;
read(a, 2);
delete (a as any).data;
read(a, 2);
a.data = 24;
read(a, 2);
Object.defineProperty(b, "current", {value: 91, configurable: true});
read(b, 2);
delete (b as any).current;
read(b, 1);
Object.defineProperty(proto, "current", {value: 42, configurable: true});
read(b, 1);
delete (proto as any).current;
Object.defineProperty(proto, "current", {set(v) { hits++; }, configurable: true});
read(b, 1);
console.log(log.join(","), hits);
