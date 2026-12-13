// superstruct's array(): the overload `array(): Struct<unknown[], undefined>` lands on the generic implementation `array<T extends Struct<any>>(Element?: T)`.
// The undefined written in the same position by the sibling overload does not satisfy T's constraint, so it cannot be used as T (T is determined by the constraint); the entries generator in the implementation body still compiles.
class Struct<T = unknown, S = unknown> {
  schema: S;
  entries: (value: unknown) => Iterable<[string | number, unknown, Struct<any> | Struct<never>]>;
  constructor(props: { schema: S; entries?: (value: unknown) => Iterable<[string | number, unknown, Struct<any> | Struct<never>]> }) {
    this.schema = props.schema;
    this.entries = props.entries ?? function* () {};
  }
}
type AnyStruct = Struct<any, any>;
function array<T extends Struct<any>>(Element: T): Struct<unknown[], T>;
function array(): Struct<unknown[], undefined>;
function array<T extends Struct<any>>(Element?: T): any {
  return new Struct({
    schema: Element,
    *entries(value) {
      if (Element && Array.isArray(value)) {
        for (const [i, v] of value.entries()) {
          yield [i, v, Element];
        }
      }
    },
  });
}
const leaf = new Struct<number, null>({ schema: null });
const a = array(leaf);
for (const [k, v, s] of a.entries([10, 20])) console.log(k, v, s === leaf);
const b = array();
for (const [k, v] of b.entries([1])) console.log("never", k, v);
console.log(b.schema === undefined);
