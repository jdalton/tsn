// date-fns buildLocalizeFn: args has type `{…} & (C extends undefined ? { argumentCallback?: undefined } : { argumentCallback: … })`,
// when C cannot be inferred both branches are present: two objects with the same field names merge into one struct (without falling back to a dynamic value); the subscript in `vals[i]`.
type Unit = 0 | 1 | 2;
type Cb<V extends Unit> = (v: V) => number;
type Args<V extends Unit, C extends Cb<V> | undefined> = {
  values: readonly string[];
  formatting?: readonly string[];
} & (C extends undefined ? { argumentCallback?: undefined } : { argumentCallback: Cb<V> });

function build<V extends Unit, C extends Cb<V> | undefined>(args: Args<V, C>): (v: V, ctx?: string) => string {
  return (v, ctx) => {
    const vals = ctx === "formatting" && args.formatting ? args.formatting : args.values;
    const i = args.argumentCallback ? args.argumentCallback(v) : v;
    return vals[i];
  };
}
const a = build({ values: ["x", "y", "z"] });
const b = build({ values: ["p", "q", "r"], formatting: ["P", "Q", "R"], argumentCallback: (v: Unit) => 2 - v });
console.log(a(1), a(2, "formatting"), b(0), b(0, "formatting"));
const show = (f: () => unknown) => console.log(JSON.stringify(f()));
show(() => a(0));
