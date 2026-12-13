// Value.Check(constant schema, v): compile-time specialization (src/codegen/tbconst.rs, same path as Compile(constant schema)). The verdicts must match the original typebox item by item:
// constant schema, a mutated schema (the compile-time computation doesn't count), the same schema object coming from both a constant and a non-constant call site, a non-constant argument, what TypeInfo can't express.
import { Type } from "typebox";
import * as Value from "typebox/value";
import { Check } from "typebox/value";

const Person = Type.Object({
  name: Type.String({ minLength: 1, maxLength: 8 }),
  age: Type.Optional(Type.Integer({ minimum: 0 })),
  kind: Type.Union([Type.Literal("a"), Type.Literal("b")]),
  tags: Type.Array(Type.String({ pattern: "^x-" }), { uniqueItems: true, maxItems: 3 }),
});
const Strict = Type.Object({ id: Type.String() }, { additionalProperties: false });
const Dict = Type.Record(Type.String(), Type.Number());
const Tree = Type.Cyclic({ Node: Type.Object({ v: Type.Number(), kids: Type.Array(Type.Ref("Node")) }) }, "Node");
const Mutated = Type.Object({ a: Type.String() });
(Mutated.properties as { [k: string]: unknown })["a"] = Type.Number();
const Late = Type.Object({ a: Type.String() });

function show(name: string, rs: boolean[]): void {
  console.log(name + " " + rs.map((r) => (r ? "1" : "0")).join(""));
}

const people: unknown[] = [
  { name: "ann", kind: "a", tags: [] },
  { name: "ann", age: 3, kind: "b", tags: ["x-1", "x-2"] },
  { name: "", kind: "a", tags: [] },
  { name: "ann", age: 1.5, kind: "a", tags: [] },
  { name: "ann", age: undefined, kind: "a", tags: [] },
  { name: "ann", kind: "c", tags: [] },
  { name: "ann", kind: "a", tags: ["y"] },
  { name: "ann", kind: "a", tags: ["x-1", "x-1"] },
  { name: "ann", kind: "a" },
  [], null, "ann", 3, undefined,
];
show("Person", people.map((x) => Value.Check(Person, x)));
show("Person2", people.map((x) => Check(Person, x)));
show("Strict", ([{ id: "a" }, { id: "a", z: 1 }, { id: 1 }, {}] as unknown[]).map((x) => Value.Check(Strict, x)));
show("Dict", ([{}, { a: 1 }, { a: "1" }, { a: NaN }, { a: Infinity }, []] as unknown[]).map((x) => Value.Check(Dict, x)));
show("Tree", ([{ v: 1, kids: [] }, { v: 1, kids: [{ v: 2, kids: [] }] }, { v: 1, kids: [{ v: "2", kids: [] }] }, { v: 1 }] as unknown[]).map((x) => Value.Check(Tree, x)));
// Compile time computed { a: string }, but at runtime it's already changed to { a: number }: follow the runtime
show("Mutated", ([{ a: "s" }, { a: 1 }] as unknown[]).map((x) => Value.Check(Mutated, x)));
// A schema written at the call site (a new object each time)
show("Inline", ([1, "1", 1.5, null] as unknown[]).map((x) => Value.Check(Type.Union([Type.Integer(), Type.Null()]), x)));
// The argument is not a constant: interpret and execute as before at runtime; the same schema object comes again from a constant call site
function checkWith(s: Parameters<typeof Check>[0], x: unknown): boolean {
  return Value.Check(s, x);
}
show("Dyn", ([{ id: "a" }, { id: "a", z: 1 }] as unknown[]).map((x) => checkWith(Strict, x)));
function arr(n: number) {
  return Type.Array(Type.Number(), { maxItems: n });
}
for (let n = 1; n <= 2; n++) show("At" + n, ([[], [1], [1, 2], ["a"]] as unknown[]).map((x) => Value.Check(arr(n), x)));
// Checked first, mutated afterwards: like the Validator produced by Compile, it only checks the first time -- here it doesn't mutate an already-checked one, only tests "mutate before first use"
(Late.properties as { [k: string]: unknown })["a"] = Type.Boolean();
show("Late", ([{ a: "s" }, { a: true }] as unknown[]).map((x) => Value.Check(Late, x)));
// Check is called again inside the argument (the inner call must not take the outer's index and use it wrongly)
show("Nested", ([{ id: "a" }, { id: 1 }] as unknown[]).map((x) => Value.Check(Type.Boolean(), Value.Check(Strict, x))));
show("Nested2", ([{ id: "a" }, { id: 1 }] as unknown[]).map((x) => Value.Check(Strict, Value.Check(Dict, x) ? x : 0)));
console.log(JSON.stringify(Value.Errors(Strict, { id: 1, z: 2 })));
