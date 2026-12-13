import { z } from "zod";

// Conformance batch: scalars and their checks. Every line prints the full safeParse outcome (data or issues + message).
function show(label: string, s: z.ZodType, inputs: unknown[]): void {
  for (let i = 0; i < inputs.length; i++) {
    const r = s.safeParse(inputs[i]);
    if (r.success) console.log(label + "#" + i, "ok", JSON.stringify(r.data));
    else console.log(label + "#" + i, "err", JSON.stringify(r.error.issues));
  }
}

const notStr: unknown[] = [1, null, undefined, true, [], {}, NaN];
show("string", z.string(), ["", "abc", ...notStr]);
show("min", z.string().min(3), ["ab", "abc", "abcd"]);
show("minmsg", z.string().min(3, "too short!"), ["ab"]);
show("minobj", z.string().min(3, { message: "obj msg" }), ["ab"]);
show("minerr", z.string().min(3, { error: "err msg" }), ["ab"]);
show("max", z.string().max(3), ["abcd", "abc"]);
show("length", z.string().length(2), ["a", "ab", "abc"]);
show("nonempty", z.string().nonempty(), ["", "x"]);
show("regex", z.string().regex(/^[a-z]+$/), ["abc", "ABC", "a1"]);
show("regexmsg", z.string().regex(/^\d+$/, "digits only"), ["12a"]);
show("startsWith", z.string().startsWith("ab"), ["abc", "xab"]);
show("endsWith", z.string().endsWith("yz"), ["xyz", "yzx"]);
show("includes", z.string().includes("mid"), ["amidst", "nope"]);
show("includesPos", z.string().includes("a", { position: 2 }), ["aab", "aba", "baa"]);
show("lowercase", z.string().lowercase(), ["abc", "aBc"]);
show("uppercase", z.string().uppercase(), ["ABC", "AbC"]);
show("trim", z.string().trim().min(2), ["  a  ", "  ab  "]);
show("toLower", z.string().toLowerCase(), ["AbC"]);
show("toUpper", z.string().toUpperCase(), ["AbC"]);
show("chain", z.string().trim().toLowerCase().min(1).max(5), ["  HELLO ", " TOOLONGX ", "   "]);
show("emoji-len", z.string().max(2), ["👍", "👍👍", "ab"]);
show("email", z.email(), ["a@b.co", "not-an-email", "x@y", "first.last+tag@example.com"]);
show("strEmail", z.string().email(), ["a@b.co", "bad"]);
show("url", z.url(), ["https://example.com", "nope", "ftp://x.y/z", "http://"]);
show("uuid", z.uuid(), ["123e4567-e89b-12d3-a456-426614174000", "123e4567-e89b-02d3-a456-426614174000", "xyz"]);
show("guid", z.guid(), ["123e4567-e89b-02d3-a456-426614174000", "xyz"]);
show("datetime", z.iso.datetime(), ["2024-01-01T00:00:00Z", "2024-01-01T00:00:00.123Z", "2024-01-01T00:00:00+02:00", "2024-01-01", "x"]);
show("datetimeOff", z.iso.datetime({ offset: true }), ["2024-01-01T00:00:00+02:00", "2024-01-01T00:00:00Z"]);
show("date", z.iso.date(), ["2024-02-29", "2024-13-01", "20240101"]);

const notNum: unknown[] = ["1", null, undefined, true, NaN, Infinity, -Infinity, {}];
show("number", z.number(), [0, -1.5, 1e21, ...notNum]);
show("int", z.number().int(), [1, 1.5, 2 ** 53, -3]);
show("zint", z.int(), [1, 1.5, "1"]);
show("positive", z.number().positive(), [1, 0, -1]);
show("nonnegative", z.number().nonnegative(), [0, -0.1]);
show("negative", z.number().negative(), [-1, 0]);
show("nonpositive", z.number().nonpositive(), [0, 1]);
show("gt", z.number().gt(5), [5, 6]);
show("gte", z.number().gte(5), [4, 5]);
show("lt", z.number().lt(5), [5, 4]);
show("lte", z.number().lte(5), [6, 5]);
show("minmaxn", z.number().min(1).max(10), [0, 1, 10, 11]);
show("multipleOf", z.number().multipleOf(0.1), [0.3, 0.35, 1]);
show("step", z.number().step(5), [10, 12]);
show("nummsg", z.number({ message: "need a number" }), ["x"]);
show("numerr", z.number({ error: (iss) => (iss.input === undefined ? "required" : "not a number") }), [undefined, "x"]);

show("boolean", z.boolean(), [true, false, "true", 0, null]);
show("null", z.null(), [null, undefined, 0]);
show("undefined", z.undefined(), [undefined, null]);
show("void", z.void(), [undefined, 1]);
show("any", z.any(), [1, "x", null, { a: 1 }]);
show("unknown", z.unknown(), [undefined, [1]]);
show("never", z.never(), [1, undefined]);

show("lit", z.literal("a"), ["a", "b", 1]);
show("litnum", z.literal(42), [42, 43, "42"]);
show("litbool", z.literal(true), [true, false]);
show("litmulti", z.literal(["a", 1, true]), ["a", 1, true, "b"]);
show("enum", z.enum(["red", "green", "blue"]), ["red", "pink", 1]);
show("enumObj", z.enum({ A: "a", B: "b" }), ["a", "A"]);
const E = z.enum(["x", "y"]);
console.log(JSON.stringify(E.options), JSON.stringify(E.enum));
show("enumExtract", E.extract(["x"]), ["x", "y"]);
show("enumExclude", E.exclude(["x"]), ["x", "y"]);

show("coerceNum", z.coerce.number(), ["12", "", "abc", null, true, 5]);
show("coerceStr", z.coerce.string(), [1, null, undefined, true, "s"]);
show("coerceBool", z.coerce.boolean(), [0, 1, "", "false", null]);
show("coerceInt", z.coerce.number().int().min(1), ["3", "0", "1.5"]);
