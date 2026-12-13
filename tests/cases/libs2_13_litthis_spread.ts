// Called on the object copied by {...o}, this is the copied object (valibot's pick / omit)
interface Schema {
  kind: string;
  entries: string[];
  run(input: string): string;
}
function object(entries: string[]): Schema {
  return {
    kind: "object",
    entries,
    run(input: string) {
      return this.kind + "[" + this.entries.filter((e) => input.includes(e)).join(",") + "]";
    },
  };
}
function pick(schema: Schema, keys: string[]): Schema {
  return { ...schema, entries: schema.entries.filter((e) => keys.includes(e)) };
}
function rename(schema: Schema, kind: string): Schema {
  const copy = { ...schema };
  copy.kind = kind;
  return copy;
}
const base = object(["a", "b", "c"]);
const p = pick(base, ["a", "c"]);
const r = rename(p, "renamed");
console.log(base.run("abc"));
console.log(p.run("abc"));
console.log(r.run("abc"));
console.log(base.run("bx"), p.run("bx"), r.run("cx"));
// Wrapping a layer: the new method calls the original (valibot's message)
function wrap(schema: Schema): Schema {
  return {
    ...schema,
    run(input: string) {
      return "<" + schema.run(input) + "|" + this.kind + ">";
    },
  };
}
const w = wrap(r);
console.log(w.run("ab"));
const w2 = rename(w, "w2");
console.log(w2.run("c"));
