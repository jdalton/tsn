// (was tests/cases-reject/m2f_r02.) A written (pointer-stored) struct handed to a constructor's dictionary parameter that the
// constructor keeps: no copy can stand for it; a dictionary view of the struct does (src/codegen/recview.rs), so later writes show.
interface Flags {
  a?: boolean;
  b?: boolean;
}
class Holder<K extends string> {
  values: Partial<Record<K, boolean>>;
  constructor(values: Partial<Record<K, boolean>>) {
    this.values = values;
  }
}
class Box<T> {
  v: T;
  constructor(v: T) {
    this.v = v;
  }
}
function unbox(b: Box<number | string>): number | string {
  return b.v;
}
const f: Flags = { a: true };
f.b = false;
const h = new Holder<keyof Flags>(f);
const g = new Holder<"x">({ x: true });
f.a = false; // the holder sees this in Node: a copy would not
console.log(JSON.stringify(h.values), JSON.stringify(g.values), unbox(new Box<number>(1)), unbox(new Box<string>("s")));
