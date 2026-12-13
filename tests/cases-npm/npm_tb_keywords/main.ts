// Handwritten comparison for the typebox stub: every constructor the stub provides (JSON, hidden markers) and every keyword the validator recognizes (each kind of failure).
// The expected output is produced by Node + the original typebox 1.3.27, compared byte by byte.
import { Type } from "typebox";
import { Compile } from "typebox/compile";
import { Check, Errors, ParseError } from "typebox/value";

// ------------------------------------------------------------------
// 1. Constructors
// ------------------------------------------------------------------
function show(name: string, s: unknown): void {
  // Non-enumerable markers ('~kind', '~optional' ...) are checked with the checks exported by the original library
  const kinds = ["Any", "Array", "BigInt", "Boolean", "Cyclic", "Integer", "Literal", "Never", "Null", "Number", "Object", "Record", "Ref", "String", "Tuple", "Undefined", "Union", "Unknown", "Unsafe", "Void"];
  const kind = kinds.filter((k) => Type.IsKind(s, k)).join("");
  const marks = [Type.IsSchema(s) ? "schema" : "", Type.IsOptional(s) ? "optional" : "", Type.IsReadonly(s) ? "readonly" : "", Type.IsUnsafe(s) ? "unsafe" : ""];
  console.log(name, JSON.stringify(s), kind, marks.filter((m) => m !== "").join(","));
}
show("Any", Type.Any());
show("Any+opt", Type.Any({ description: "d", title: "t" }));
show("Array", Type.Array(Type.String(), { minItems: 1, maxItems: 3, uniqueItems: true, description: "a" }));
show("BigInt", Type.BigInt());
show("Boolean", Type.Boolean({ default: false }));
show("Cyclic", Type.Cyclic({ Node: Type.Object({ id: Type.Integer(), next: Type.Optional(Type.Ref("Node")) }) }, "Node"));
show("Integer", Type.Integer({ minimum: 0, exclusiveMaximum: 10, multipleOf: 2 }));
show("Literal s", Type.Literal("x"));
show("Literal n", Type.Literal(3));
show("Literal b", Type.Literal(false, { description: "no" }));
show("Never", Type.Never());
show("Null", Type.Null());
show("Number", Type.Number({ minimum: -1.5, maximum: 2 }));
show("Object", Type.Object({ a: Type.String(), b: Type.Optional(Type.Number()), c: Type.Readonly(Type.Boolean()) }, { additionalProperties: false, title: "T" }));
show("Object empty", Type.Object({}));
show("Object all optional", Type.Object({ a: Type.Optional(Type.String()) }));
show("Optional", Type.Optional(Type.String({ description: "o" })));
show("Readonly", Type.Readonly(Type.String()));
show("Optional Readonly", Type.Optional(Type.Readonly(Type.Integer())));
show("Record string", Type.Record(Type.String(), Type.Number()));
show("Record pattern", Type.Record(Type.String({ pattern: "^a" }), Type.Number(), { description: "r" }));
show("Record integer", Type.Record(Type.Integer(), Type.Boolean()));
show("Record number", Type.Record(Type.Number(), Type.Boolean()));
show("Ref", Type.Ref("Foo"));
show("String", Type.String({ minLength: 1, maxLength: 4, pattern: "^[a-z]+$" }));
show("Tuple", Type.Tuple([Type.String(), Type.Number()]));
show("Undefined", Type.Undefined());
show("Union", Type.Union([Type.Literal("a"), Type.Literal("b")], { default: "a" }));
show("Unknown", Type.Unknown());
show("Void", Type.Void());
show("Unsafe", Type.Unsafe<string>(Type.String({ format: "email" })));
show("Unsafe json", Type.Unsafe<number>(JSON.parse('{"type":"number","x-extra":[1,{"y":2}]}')));

// The constructor's input is not mutated: the same schema is used twice
const shared = Type.String();
const o1 = Type.Object({ a: shared, b: Type.Optional(shared) });
show("shared", o1);
show("shared after", shared);

// ------------------------------------------------------------------
// 2. Validation: pass and failure for each keyword
// ------------------------------------------------------------------
function run(name: string, schema: unknown, values: string[]): void {
  const v = Compile(schema as Parameters<typeof Compile>[0]);
  console.log(`== ${name}`);
  for (const text of values) {
    const value: unknown = JSON.parse(text);
    const ok = v.Check(value);
    console.log(ok ? "ok" : "no", text, Check(schema as Parameters<typeof Check>[0], value) === ok);
    for (const e of v.Errors(value)) console.log("  " + JSON.stringify(e));
  }
}
function raw(name: string, schemaText: string, values: string[]): void {
  run(name, JSON.parse(schemaText), values);
}

run("Any", Type.Any(), ["1", "null", "{}"]);
run("Never", Type.Never(), ["1", "null"]);
run("Null", Type.Null(), ["null", "0", "\"\""]);
run("Boolean", Type.Boolean(), ["true", "0"]);
run("Number", Type.Number({ minimum: 1, maximum: 3 }), ["1", "3", "0", "4", "2.5", "\"2\""]);
run("Number exclusive", Type.Number({ exclusiveMinimum: 1, exclusiveMaximum: 3 }), ["1", "3", "2"]);
run("Integer", Type.Integer({ multipleOf: 3 }), ["3", "4", "3.5", "-9", "1e3", "0"]);
run("multipleOf decimal", Type.Number({ multipleOf: 0.1 }), ["0.3", "0.35", "1", "7.000000001"]);
run("String", Type.String({ minLength: 2, maxLength: 4, pattern: "^[a-z]+$" }), ["\"ab\"", "\"a\"", "\"abcde\"", "\"AB\"", "\"A\"", "5"]);
run("String grapheme", Type.String({ minLength: 2, maxLength: 2 }), ["\"👍🏽x\"", "\"e\\u0301e\\u0301\"", "\"🇨🇳🇺🇸\"", "\"👨‍👩‍👧\"", "\"a\\u0300\\u0301\"", "\"abc\""]);
run("Literal", Type.Literal("x"), ["\"x\"", "\"y\"", "1"]);
run("Union", Type.Union([Type.String(), Type.Integer({ minimum: 0 })]), ["\"a\"", "3", "-1", "null", "[]"]);
run("Array", Type.Array(Type.Integer(), { minItems: 1, maxItems: 3, uniqueItems: true }), ["[1]", "[]", "[1,2,3,4]", "[1,1]", "[1,\"a\",2.5]", "{}"]);
run("uniqueItems deep", Type.Array(Type.Unknown(), { uniqueItems: true }), ["[{\"a\":1,\"b\":2},{\"b\":2,\"a\":1}]", "[[1,2],[2,1]]", "[1,\"1\",true,null,{},[]]", "[null,null]", "[0,-0]"]);
run("Object", Type.Object({ a: Type.String(), b: Type.Optional(Type.Number()) }), ["{\"a\":\"x\"}", "{\"a\":\"x\",\"b\":1,\"c\":2}", "{}", "{\"a\":1,\"b\":\"x\"}", "[]", "null"]);
run("Object closed", Type.Object({ a: Type.String() }, { additionalProperties: false }), ["{\"a\":\"x\"}", "{\"a\":\"x\",\"b\":1,\"c\":2}", "{\"b\":1}"]);
run("Object additional schema", Type.Object({ a: Type.String() }, { additionalProperties: Type.Number() }), ["{\"a\":\"x\",\"b\":1}", "{\"a\":\"x\",\"b\":\"y\",\"c\":\"z\"}"]);
run("Record", Type.Record(Type.String(), Type.Number()), ["{}", "{\"a\":1}", "{\"a\":\"x\",\"b\":2,\"c\":null}"]);
run("Record pattern", Type.Record(Type.String({ pattern: "^a" }), Type.Number()), ["{\"ab\":1}", "{\"ab\":\"x\",\"b\":1}"]);
run("Record integer", Type.Record(Type.Integer(), Type.Boolean()), ["{\"1\":true}", "{\"1\":1,\"x\":true}"]);
run("Tuple", Type.Tuple([Type.String(), Type.Number()]), ["[\"a\",1]", "[\"a\"]", "[\"a\",1,2]", "[1,\"a\"]"]);
run("Cyclic", Type.Cyclic({ Node: Type.Object({ id: Type.Integer(), next: Type.Optional(Type.Ref("Node")) }) }, "Node"), ["{\"id\":1}", "{\"id\":1,\"next\":{\"id\":2,\"next\":{\"id\":\"3\"}}}", "{\"next\":{}}"]);
run("many errors", Type.Object({ a: Type.String(), b: Type.String(), c: Type.String(), d: Type.String(), e: Type.String() }), ["{\"a\":1,\"b\":2,\"c\":3,\"d\":4,\"e\":5}", "{}"]);

// The stub's validation all goes through the tsn:reflect kernel (fromSchema into TypeInfo then check / validate), only recognizing schemas TypeInfo can express:
// Everything built by Type.* is recognized (all 345 of pi's are, see npm_tb_pi_check). In hand-written JSON Schema, oneOf, if/then/else, contains,
// prefixItems, unevaluated*, propertyNames, dependencies, $anchor, and the like: the kernel reports "not supported yet" explicitly, checked in tests/cases/reflect_21_fromschema_unsupported.
raw("type kinds", `{"anyOf":[{"type":"object"},{"type":"array"},{"type":"boolean"},{"type":"integer"}]}`, ["{}", "1.5"]);
raw("format regex", `{"type":"string","format":"regex"}`, ["\"^a+$\"", "\"(\"", "\"[\""]);
raw("nested anyOf errors", `{"type":"object","properties":{"x":{"anyOf":[{"type":"string","minLength":3},{"type":"array","items":{"type":"number"}}]}}}`, ["{\"x\":\"ab\"}", "{\"x\":[1,\"a\"]}", "{\"x\":\"abc\"}"]);
raw("empty", `{}`, ["1", "{}"]);
raw("title only", `{"title":"x","description":"y","default":3}`, ["null"]);

// bigint, undefined, void: can't be written in JSON, so the values are given directly
const big = Compile(Type.BigInt());
for (const v of [2n, 3n, 12n, 0n, 4, "4"]) {
  console.log("BigInt", String(v), big.Check(v), big.Errors(v).map((e) => `${e.keyword} ${e.schemaPath} ${e.instancePath} ${e.message}`).join(" | "));
}
// Undefined, Void go through Value.Check / Value.Errors (the Parse of the Validator<..., undefined> produced by Compile in the stub has to convert a dynamic value to undefined, not supported yet)
const und = Type.Undefined();
console.log("Undefined", Check(und, undefined), Check(und, null), JSON.stringify(Errors(und, null)));
const vd = Type.Void();
console.log("Void", Check(vd, undefined), Check(vd, 0), JSON.stringify(Errors(vd, 0)));
const opt = Compile(Type.Object({ a: Type.Optional(Type.String()) }));
const withUndef: unknown = JSON.parse("{}");
(withUndef as Record<string, unknown>)["a"] = undefined;
console.log("optional undefined", opt.Check(withUndef), JSON.stringify(opt.Errors(withUndef)));

// Parse: returns the original value on success, throws ParseError on failure
const p = Compile(Type.Object({ n: Type.Number() }));
const good: unknown = JSON.parse("{\"n\":1}");
// (don't compare identity: the result's type is { n: number }; tsn copies when converting a dynamic value to a fixed-layout object)
console.log("Parse ok", JSON.stringify(p.Parse(good)));
try {
  p.Parse(JSON.parse("{\"n\":\"x\"}"));
  console.log("Parse no throw");
} catch (e) {
  console.log("Parse throws", e instanceof ParseError, e instanceof Error, (e as Error).message);
}
console.log("Value.Errors", JSON.stringify(Errors(Type.String(), 1)));
