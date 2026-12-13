// Compile(constant schema): compile-time specialization (src/codegen/tbconst.rs). The verdicts must match the original typebox item by item,
// including NaN, Infinity, fields whose value is undefined, Records with newlines in keys, and the case where the schema object was mutated (the compile-time computation doesn't count).
import { Type } from "typebox";
import { Compile } from "typebox/compile";

const Name = Type.String({ minLength: 1, maxLength: 8, description: "名字" });
const KINDS = { a: "alpha", b: "beta" } as const;
const PREFIX = "x-";

const Person = Type.Object({
  name: Name,
  age: Type.Optional(Type.Integer({ minimum: 0 })),
  score: Type.Number({ exclusiveMaximum: 100 }),
  kind: Type.Union([Type.Literal(KINDS.a), Type.Literal(KINDS.b)]),
  any: Type.Unknown(),
  tags: Type.Array(Type.String({ pattern: `^${PREFIX}` }), { uniqueItems: true, maxItems: 3 }),
});
const Strict = Type.Object({ id: Type.String(), note: Type.Optional(Type.String()) }, { additionalProperties: false });
const Extra = Type.Object({ id: Type.String() }, { additionalProperties: Type.Number() });
const Dict = Type.Record(Type.String(), Type.Integer());
const Keyed = Type.Record(Type.String({ pattern: "^k[0-9]+$" }), Type.Boolean(), { additionalProperties: false });
const NumKeys = Type.Record(Type.Number(), Type.String());
const Pair = Type.Tuple([Type.String(), Type.Number()]);
const Tree = Type.Cyclic({ Node: Type.Object({ v: Type.Number(), kids: Type.Array(Type.Ref("Node")) }) }, "Node");
const Mixed = Type.Union([Type.Null(), Type.Boolean(), Type.Object({ t: Type.Literal(1) })]);
const Opaque = Type.Object({ when: Type.String({ format: "date-time" }), mail: Type.Optional(Type.String({ format: "email" })) });
const Mutated = Type.Object({ a: Type.String() });
(Mutated.properties as { [k: string]: unknown })["a"] = Type.Number();


// Small helper functions (expanded at compile time when the argument is a constant; pi's colorValue, timeoutSetting are like this)
function colorValue(description?: string) {
  const palette = Type.Integer({ minimum: 0, maximum: 255 });
  return Type.Union([Type.String({ pattern: "^#" }), palette], description ? { description } : {});
}
const limited = (max: number, unit = "ms") => Type.Number({ minimum: 0, maximum: max, description: `in ${unit}` });
const Theme = Type.Object({ fg: colorValue("前景"), bg: Type.Optional(colorValue()), wait: limited(10), tries: limited(3, "次") });
// Object spread (pi's ModelsConfigSchema is Type.Object({ $schema: ..., ...ModelsConfigProperties }))
const BaseProps = { id: Type.String(), n: Type.Optional(Type.Number()) };
const Spread = Type.Object({ $schema: Type.Optional(Type.String()), ...BaseProps, n: Type.Integer() });
// The argument is not a constant: interpret and execute as before at runtime
function compileAt(n: number) {
  return Compile(Type.Array(Type.Number(), { maxItems: n }));
}

function show(name: string, rs: boolean[]): void {
  console.log(name + " " + rs.map((r) => (r ? "1" : "0")).join(""));
}

const vPerson = Compile(Person);
show("Person", ([
    { name: "ann", score: 1, kind: "alpha", any: null, tags: [] },
    { name: "ann", age: 3, score: 99.5, kind: "beta", tags: ["x-1", "x-2"] },
    { name: "ann", score: 1, kind: "alpha", tags: [] },
    { name: "ann", score: 1, kind: "alpha", any: undefined, tags: [] },
    { name: "", score: 1, kind: "alpha", any: 1, tags: [] },
    { name: "ann", age: 1.5, score: 1, kind: "alpha", any: 1, tags: [] },
    { name: "ann", age: undefined, score: 1, kind: "alpha", any: 1, tags: [] },
    { name: "ann", score: NaN, kind: "alpha", any: 1, tags: [] },
    { name: "ann", score: Infinity, kind: "alpha", any: 1, tags: [] },
    { name: "ann", score: 100, kind: "alpha", any: 1, tags: [] },
    { name: "ann", score: 1, kind: "gamma", any: 1, tags: [] },
    { name: "ann", score: 1, kind: "alpha", any: 1, tags: ["y"] },
    { name: "ann", score: 1, kind: "alpha", any: 1, tags: ["x-1", "x-1"] },
    { name: "ann", score: 1, kind: "alpha", any: 1, tags: ["x-1", "x-2", "x-3", "x-4"] },
    [], null, "ann",
  ] as unknown[]).map((x) => vPerson.Check(x)));
const vStrict = Compile(Strict);
show("Strict", ([{ id: "a" }, { id: "a", note: "n" }, { id: "a", z: 1 }, { id: "a", note: undefined }, { id: 1 }] as unknown[]).map((x) => vStrict.Check(x)));
const vExtra = Compile(Extra);
show("Extra", ([{ id: "a" }, { id: "a", n: 1 }, { id: "a", n: "1" }, { id: "a", n: NaN }] as unknown[]).map((x) => vExtra.Check(x)));
const vDict = Compile(Dict);
show("Dict", ([{}, { a: 1, b: 2 }, { a: 1.5 }, { "a\nb": 1.5 }, { "a\nb": 1 }, []] as unknown[]).map((x) => vDict.Check(x)));
const vKeyed = Compile(Keyed);
show("Keyed", ([{}, { k1: true }, { k1: 1 }, { k1: true, z: true }, { kx: true }] as unknown[]).map((x) => vKeyed.Check(x)));
const vNumKeys = Compile(NumKeys);
show("NumKeys", ([{}, { "1": "a", "2.5": "b" }, { "1": 1 }, { x: 1 }, { "-0": 1 }] as unknown[]).map((x) => vNumKeys.Check(x)));
const vPair = Compile(Pair);
show("Pair", ([["a", 1], ["a"], ["a", 1, 2], [1, "a"], ["a", NaN]] as unknown[]).map((x) => vPair.Check(x)));
const vTree = Compile(Tree);
show("Tree", ([{ v: 1, kids: [] }, { v: 1, kids: [{ v: 2, kids: [] }] }, { v: 1, kids: [{ v: "2", kids: [] }] }, { v: 1 }] as unknown[]).map((x) => vTree.Check(x)));
const vMixed = Compile(Mixed);
show("Mixed", ([null, true, { t: 1 }, { t: 2 }, 0] as unknown[]).map((x) => vMixed.Check(x)));
const vOpaque = Compile(Opaque);
show("Opaque", ([{ when: "2024-01-02T03:04:05Z" }, { when: "2024-13-02T03:04:05Z" }, { when: "2024-01-02T03:04:05Z", mail: "a@b.co" }, { when: "2024-01-02T03:04:05Z", mail: "a@" }] as unknown[]).map((x) => vOpaque.Check(x)));
const vMutated = Compile(Mutated);
show("Mutated", ([{ a: "s" }, { a: 1 }] as unknown[]).map((x) => vMutated.Check(x)));
const vTheme = Compile(Theme);
show("Theme", ([{ fg: "#fff", wait: 10, tries: 0 }, { fg: 255, bg: "#0", wait: 0, tries: 3 }, { fg: 256, wait: 1, tries: 1 }, { fg: "red", wait: 1, tries: 1 }, { fg: 1, wait: 11, tries: 1 }, { fg: 1, wait: 1, tries: 3.5 }, { fg: 1, bg: null, wait: 1, tries: 1 }] as unknown[]).map((x) => vTheme.Check(x)));
const vInline = Compile(colorValue("x"));
show("Inline", ([0, "#", "x", 1.5, null] as unknown[]).map((x) => vInline.Check(x)));
const vAt = compileAt(2);
show("At", ([[], [1, 2], [1, 2, 3], ["a"]] as unknown[]).map((x) => vAt.Check(x)));
const vSpread = Compile(Spread);
show("Spread", ([{ id: "a", n: 1 }, { id: "a" }, { id: "a", n: 1.5 }, { $schema: "x", id: "a", n: 2 }, { $schema: 1, id: "a", n: 2 }] as unknown[]).map((x) => vSpread.Check(x)));
