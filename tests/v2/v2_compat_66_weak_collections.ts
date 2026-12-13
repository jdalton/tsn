// entry must not keep its key alive (gc lane).
class Session {
  constructor(readonlyId: string) {
    this.id = readonlyId;
  }
  id: string;
}
const bindings = new WeakMap<Session, { pid: number }>();
const seen = new WeakSet<object>();
const a = new Session("a");
const b = new Session("a");
bindings.set(a, { pid: 1 });
seen.add(a);
console.log(bindings.get(a)?.pid, bindings.get(b), bindings.has(b), seen.has(a), seen.has(b));
try {
  (bindings as WeakMap<object, unknown>).set("x" as unknown as object, 1);
} catch (e) {
  console.log((e as Error).constructor.name, (e as Error).message);
}
console.log(bindings.delete(a), bindings.has(a), Object.prototype.toString.call(bindings));
