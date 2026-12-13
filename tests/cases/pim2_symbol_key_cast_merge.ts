// A symbol-keyed property destructured from `o as Internal` (openai's constructor: `clientOptions as InternalClientOptions`,
// `withOptions` passes `{ ...options, [inheritedDataResidencySelection]: true }`): the plain options struct has no field for the key,
// so the two types share one struct (merge classes) and the key survives the trip through the constructor parameter.
const sel = Symbol("sel");
interface Options { a?: string; b?: number }
type Internal = Options & { [sel]?: boolean };
class Client {
  a: string;
  s: boolean;
  constructor(o: Options = {}) {
    const { a = "def", [sel]: s = false, ...rest } = o as Internal;
    this.a = a;
    this.s = s;
    console.log("rest", rest.b);
  }
  with(o: Options): Client {
    const opts: Internal = { ...o, a: this.a, [sel]: true };
    return new Client(opts);
  }
}
const c = new Client({ b: 1 });
const d = c.with({ b: 2 });
console.log(c.a, c.s, d.a, d.s);
