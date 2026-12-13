// `new globalThis.WeakSet<T>()` in a static private field (openai's client.ts: `static #sanitizedLoggers = new globalThis.WeakSet<Logger>()`),
// and other built-in classes constructed through globalThis.
class Registry {
  static #seen = new globalThis.WeakSet<object>();
  static mark(x: object): boolean {
    const had = Registry.#seen.has(x);
    Registry.#seen.add(x);
    return had;
  }
}
const o = {};
console.log(Registry.mark(o), Registry.mark(o), Registry.mark({}));
const m = new globalThis.Map<string, number>([["a", 1]]);
m.set("b", 2);
console.log(m.get("a"), m.size);
