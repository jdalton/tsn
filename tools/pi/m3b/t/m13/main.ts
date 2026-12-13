// openai client.ts:554 `const { [inheritedDataResidencySelection]: inherited = false, ...opts } = clientOptions as InternalClientOptions`
// with clientOptions held as a dictionary: a dictionary never holds a symbol key (every copy into one stops when such a key has a value,
// src/codegen/symdict.rs), so the property is absent and the default applies, as in Node.
const SEL = Symbol("sel");
type Opts = { name?: string; n?: number };
type Internal = Opts & { [SEL]?: boolean };
function norm(o: Opts): Opts {
  const rec: Record<string, unknown> = { ...o };
  for (const k of Object.keys(rec)) if (rec[k] === undefined) delete rec[k];
  return rec as Opts;
}
function read(o: Opts): string {
  const { [SEL]: inherited = false, name = "none", ...rest } = o as Internal;
  return `${inherited} ${name} ${JSON.stringify(rest)}`;
}
console.log(read(norm({ name: "a", n: 2 })));
console.log(read(norm({})));
