// `{ [k: string]: unknown } & { readonly [STATIC]?: T }`: the symbol-keyed member only carries type-inference information, and at runtime the whole thing is a dictionary
declare const STATIC: unique symbol;
type Schema<T = unknown> = { readonly [keyword: string]: unknown } & { readonly [STATIC]?: T };
type Static<S> = S extends { readonly [STATIC]?: infer T } ? T : unknown;
function str(options: { readonly minLength?: number; readonly pattern?: string } = {}): Schema<string> {
  return { type: "string", ...options };
}
function num(): Schema<number> {
  return { type: "number" };
}
function describe(s: Schema): string {
  return Object.keys(s).map((k) => `${k}=${JSON.stringify(s[k])}`).join(" ");
}
const a = str({ minLength: 2 });
const b = num();
const v: Static<typeof b> = 3;
console.log(describe(a), "|", describe(b), "|", JSON.stringify(a), v);
