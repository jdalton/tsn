// A dictionary spread fills fields the result's type declares required (pi's compat-schema.ts mergeCompatProperties:
// `return { ...merged, ...overrides } as MergedCompatProperties<…>` with merged a Record built at runtime).
type Schema = { kind: string; optional?: boolean };
type Properties = Record<string, Schema>;
type UnionToIntersection<U> = (U extends unknown ? (v: U) => void : never) extends (v: infer I) => void ? I : never;
type Merged<G extends readonly Properties[], O extends Properties> = Omit<UnionToIntersection<G[number]>, keyof O> & O;

function merge<const G extends readonly Properties[], const O extends Properties>(groups: G, overrides: O): Merged<G, O> {
  const merged: Record<string, Schema> = {};
  for (const props of groups) {
    for (const [name, schema] of Object.entries(props)) merged[name] = schema;
  }
  return { ...merged, ...overrides } as Merged<G, O>;
}

const A = { alpha: { kind: "bool" }, shared: { kind: "num" } } satisfies Properties;
const B = { beta: { kind: "str", optional: true }, shared: { kind: "num" } } satisfies Properties;
const Over = { shared: { kind: "any" } } satisfies Properties;
const M = merge([A, B], Over);
console.log(M.alpha.kind, M.beta.kind, M.beta.optional, M.shared.kind);
console.log(Object.keys(M).join(","));
for (const [k, s] of Object.entries(M)) console.log(k, s.kind, (s as Schema).optional);
