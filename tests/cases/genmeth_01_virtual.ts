// A generic method on an abstract class, with each subclass implementing its own (dispatched by method table); a generic subclass also has its own type parameters; called through an interface
interface Key<T> {
  readonly token: symbol;
  readonly valueType?: (value: T) => T;
}
interface Ctx {
  readonly name: string;
  value<T>(key: Key<T>): T | undefined;
  describe(): string;
}
const NAME: Key<string> = Object.freeze({ token: Symbol("name") });
const COUNT: Key<number> = { token: Symbol("count") };
const TAGS: Key<string[]> = { token: Symbol("tags") };
abstract class Base implements Ctx {
  abstract value<T>(key: Key<T>): T | undefined;
  abstract describe(): string;
  get name(): string { return this.value(NAME) ?? "none"; }
}
class Empty extends Base {
  value<T>(_key: Key<T>): T | undefined { return undefined; }
  describe(): string { return "empty"; }
}
class WithValue<T> extends Base {
  readonly #parent: Ctx;
  readonly #key: Key<T>;
  readonly #value: T;
  constructor(parent: Ctx, key: Key<T>, value: T) { super(); this.#parent = parent; this.#key = key; this.#value = value; }
  value<V>(key: Key<V>): V | undefined {
    if (key.token === this.#key.token) return this.#value as unknown as V;
    return this.#parent.value(key);
  }
  describe(): string { return this.#parent.describe() + ".With(" + (this.#key.token.description ?? "?") + ")"; }
}
function withValue<T>(parent: Ctx, key: Key<T>, value: T): Ctx {
  return new WithValue(parent, key, value);
}
const root: Ctx = new Empty();
const a = withValue(root, NAME, "alice");
const b = withValue(a, COUNT, 3);
const c = withValue(b, TAGS, ["x", "y"]);
console.log(c.name, c.describe(), c.value(COUNT), c.value(NAME), root.value(COUNT));
const n: number = (c.value(COUNT) ?? 0) + 1;
console.log(n, (c.value(TAGS) ?? []).join("+"), root.name);
const direct = new WithValue(root, COUNT, 41);
console.log((direct.value(COUNT) ?? 0) + 1, direct.value(NAME) === undefined);
