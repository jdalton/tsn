// `new` through a structural view of the global object whose construct signatures return the program's own interfaces.
interface Deref<T> {
  deref: () => T | undefined;
}
interface Registry {
  register: (target: object, held: string, token: object) => void;
  unregister: (token: object) => boolean;
}
const g = globalThis as typeof globalThis & {
  WeakRef?: new <T extends object>(target: T) => Deref<T>;
  FinalizationRegistry?: new (cleanup: (held: string) => void) => Registry;
};
console.log(typeof g.WeakRef, typeof g.FinalizationRegistry);
const reg =
  typeof g.FinalizationRegistry === "function"
    ? new g.FinalizationRegistry((held: string) => {
        console.log("cleanup", held);
      })
    : undefined;
const box = [1, 2, 3];
if (typeof g.WeakRef === "function" && reg) {
  const ref = new g.WeakRef(box);
  const tok = {};
  reg.register(box, "box", tok);
  console.log(ref.deref()?.length, reg.unregister(tok), reg.unregister(tok));
}
