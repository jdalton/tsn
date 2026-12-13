// valibot's pick / omit: in a generic instantiation, `// @ts-expect-error`'s `{}` is then filled by key, `{ ...entries }` is then delete'd,
// the result and schema are spread into a new schema (`'~run'` makes the schema stored as a dictionary), and inside the method `this.entries` is read as a dictionary
interface Item { kind: string }
type Entries = Record<string, Item>;
interface Schema<E extends Entries> {
  readonly entries: E;
  readonly "~run": (v: Record<string, unknown>) => string;
}
function object<const E extends Entries>(entries: E): Schema<E>;
function object(entries: Entries): Schema<Entries> {
  return {
    entries,
    "~run"(v) {
      const out: string[] = [];
      for (const k in this.entries) out.push(`${k}:${this.entries[k].kind}:${typeof v[k]}`);
      return out.join(",");
    },
  };
}
function pick<const S extends Schema<Entries>, const K extends readonly (keyof S["entries"])[]>(schema: S, keys: K): Schema<Entries> {
  // @ts-expect-error
  const entries: Pick<S["entries"], K[number]> = {};
  for (const key of keys) {
    // @ts-expect-error
    entries[key] = schema.entries[key];
  }
  return { ...schema, entries };
}
function omit<const S extends Schema<Entries>, const K extends readonly (keyof S["entries"])[]>(schema: S, keys: K): Schema<Entries> {
  // @ts-expect-error
  const entries: Omit<S["entries"], K[number]> = {
    ...schema.entries,
  };
  for (const key of keys) {
    // @ts-expect-error
    delete entries[key];
  }
  return { ...schema, entries };
}
const User = object({ name: { kind: "string" }, age: { kind: "number" }, tags: { kind: "array" } });
const input = { name: "Ada", age: 36, tags: [] };
console.log(User["~run"](input));
const P = pick(User, ["name"]);
console.log(P["~run"](input));
const O = omit(User, ["age"]);
console.log(O["~run"](input));
