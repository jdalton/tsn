// A class instance (user class, built-in WeakRef) used as an object type whose members are function-typed properties.
interface Deref<T> {
  deref: () => T | undefined;
}
interface Registry {
  register: (target: object, held: string, token: object) => void;
  unregister: (token: object) => boolean;
}
function show(r: Deref<number[]>): void {
  console.log(r.deref()?.length);
}
class Holder {
  v: number[];
  constructor(v: number[]) {
    this.v = v;
  }
  deref(): number[] | undefined {
    return this.v;
  }
}
show(new Holder([4, 5]));
const w = new WeakRef([1, 2, 3]);
show(w);
const refs: Deref<number[]>[] = [w, new Holder([6])];
for (const r of refs) console.log(r.deref()?.join(","));
const fr = new FinalizationRegistry<string>((held) => console.log("cleanup", held));
const reg: Registry = fr;
const tok = {};
reg.register({}, "a", tok);
console.log(reg.unregister(tok), reg.unregister(tok));
const d = w.deref;
console.log(typeof d);
