interface Span { name(): string }
const NOOP: Span = { name: () => "noop" };
interface Key<T> {
  readonly token: symbol;
  readonly valueType?: (value: T) => T;
}
interface Ctx {
  readonly span: Span;
  value<T>(key: Key<T>): T | undefined;
}
const SPAN_KEY: Key<Span> = Object.freeze({ token: Symbol("span") });
abstract class Base implements Ctx {
  abstract value<T>(key: Key<T>): T | undefined;
  get span(): Span { return this.value(SPAN_KEY) ?? NOOP; }
}
class Empty extends Base {
  value<T>(_key: Key<T>): T | undefined { return undefined; }
}
const root: Ctx = new Empty();
console.log(root.span.name());
