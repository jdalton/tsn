// A class inside a generic function implements an interface whose getter type is the outer type parameter T: when reading the getter through interface dispatch, T is computed from the instantiation the class is in
interface HasVal<T> {
  get val(): T;
  show(): string;
}
function make<T>(v: T) {
  class Box implements HasVal<T> {
    #v: T = v;
    get val(): T {
      return this.#v;
    }
    show(): string {
      return 'box ' + String(this.#v);
    }
  }
  return new Box();
}
function read<T>(h: HasVal<T>): T {
  return h.val;
}
const hs: HasVal<bigint>[] = [make(5n), make(7n)];
console.log(hs.map((h) => read(h) + 1n).join(','), hs[0].show());
