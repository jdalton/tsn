// Generic class + generic method + type gymnastics.
type Elem<T> = T extends (infer E)[] ? E : never;
class Stack<T extends unknown[]> {
  items: T;
  constructor(items: T) { this.items = items; }
  top(): Elem<T> { return this.items[this.items.length - 1] as Elem<T>; }
  pairWith<R>(r: R): [Elem<T>, R] { return [this.top(), r]; }
}
const s = new Stack([1, 2, 3]);
const p = s.pairWith("z");
console.log(s.top() + 10, p[0] * 2, p[1].toUpperCase());
const t = new Stack(["a", "bb"]);
console.log(t.top().length, t.pairWith(5)[1] + 1);
type Events = { open: { id: number }; close: { reason: string } };
class Bus<E extends Record<string, unknown>> {
  log: string[] = [];
  emit<K extends keyof E & string>(k: K, p: E[K], show: (p: E[K]) => string): void { this.log.push(k + ":" + show(p)); }
}
const b = new Bus<Events>();
b.emit("open", { id: 7 }, (p) => String(p.id));
b.emit("close", { reason: "done" }, (p) => p.reason);
console.log(b.log.join(" "));
