// An object union whose field type is a type parameter ({ kind: "v"; v: T } | { kind: "n" }): the union group is one struct for the whole program,
// different generic instantiations (T is a number, is a string) share it; this field is stored as a dynamic value and read according to the type at that time.
type Slot<T> = { kind: "v"; v: T } | { kind: "n" };
class Holder<T> {
  #slot: Slot<T> = { kind: "n" };
  #log: string[] = [];
  put(v: T): void { this.#slot = { kind: "v", v }; this.#log.push("put"); }
  clear(): void { this.#slot = { kind: "n" }; this.#log.push("clear"); }
  show(): string {
    const s = this.#slot;
    return s.kind === "v" ? "v=" + String(s.v) : "none";
  }
  get log(): string { return this.#log.join(","); }
}
const a = new Holder<number>();
const b = new Holder<string>();
console.log(a.show(), b.show());
a.put(40);
b.put("x");
console.log(a.show(), b.show());
a.clear();
console.log(a.show(), b.show(), a.log, b.log);
