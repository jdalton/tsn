export {};
class Drain {
  #held = 0;
  get holding(): boolean {
    return this.#held > 0;
  }
  set holds(n: number) {
    this.#held = n;
  }
}
type View = { readonly holding: boolean };
const d = new Drain();
const v: View = d;
console.log(v.holding, JSON.stringify(d), Object.keys(d).length);
d.holds = 2;
console.log(v.holding, "holding" in d, Object.hasOwn(d, "holding"));

let abandoned = false;
const handle = {
  pid: 7,
  get abandoned() {
    return abandoned;
  },
};
const copy = { ...handle };
abandoned = true;
console.log(handle.abandoned, copy.abandoned, JSON.stringify(handle));
const desc = Object.getOwnPropertyDescriptor(handle, "abandoned");
console.log(typeof desc?.get, desc?.enumerable, "value" in (desc ?? {}));
