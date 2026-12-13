// node:querystring: escape / unescape and parse / stringify with encode / decode as aliases.
// The interesting parts are the ones that differ from URLSearchParams: "+" is a literal plus, the returned object is a dictionary,
// a repeated key collects its values in an array, parsing stops after maxKeys pieces (1000 by default; 0 or a fractional value means
// no limit), and the two decoders differ on malformed input (querystring.unescape falls back to byte decoding, parse keeps the
// characters that are not part of an escape).
import { escape, unescape, parse, stringify, encode, decode } from "node:querystring";
import * as qs from "node:querystring";

// The parsed value of a key: a single string, or an array when the key appeared more than once.
function show(v: string | string[] | undefined): string {
  if (v === undefined) return "<missing>";
  if (Array.isArray(v)) return "[" + v.join("|") + "]";
  return JSON.stringify(v);
}

function dump(q: object): string {
  const parts: string[] = [];
  for (const k of Object.keys(q)) parts.push(JSON.stringify(k) + ":" + show((q as Record<string, string | string[]>)[k]));
  return "{" + parts.join(", ") + "}";
}

// ---- escape: every printable ASCII character, then some text that needs UTF-8
let safe = "";
let encoded = "";
for (let c = 32; c < 127; c++) {
  const ch = String.fromCharCode(c);
  if (escape(ch) === ch) safe += ch;
  else encoded += ch + ">" + escape(ch) + " ";
}
console.log("safe:", JSON.stringify(safe));
console.log("encoded:", encoded);
console.log("text:", escape("a b+c&d=e/f?g#h"), escape("中文"), escape("é"), escape("😀"), JSON.stringify(escape("")));
console.log("escape twice:", escape(escape("中 文")));

// ---- unescape: valid escapes, and the byte-level fallback that keeps malformed escapes as they are
console.log("unescape:", JSON.stringify(unescape("%E4%B8%AD%E6%96%87")), JSON.stringify(unescape("a%20b")), JSON.stringify(unescape("a+b")));
console.log("unescape malformed:", JSON.stringify(unescape("%zz")), JSON.stringify(unescape("%2")), JSON.stringify(unescape("%")), JSON.stringify(unescape("100%")));
console.log("unescape bad utf8:", JSON.stringify(unescape("%E4%B8")), JSON.stringify(unescape("%80%80")), JSON.stringify(unescape("%ED%A0%80")));
// the fallback is byte-wise: a character that is not part of an escape contributes its low byte (é is U+00E9, so one byte)
console.log("unescape byte fallback:", JSON.stringify(unescape("é%zz")), JSON.stringify(unescape("中%zz")));

// ---- parse
console.log("parse simple:", dump(parse("a=1&b=2")));
console.log("parse repeat:", dump(parse("a=1&b=0&a=2&a=3")));
console.log("parse no eq:", dump(parse("a&b=&=x&c=1=2")));
console.log("parse empty pieces:", dump(parse("a=1&&b=2&")), dump(parse("")), dump(parse("&")));
console.log("parse escaped:", dump(parse("a%20b=c%20d&%E4%B8%AD=%E6%96%87&e=a+b&f=%zz&g=%E4%B8")));
// a piece without "=" keeps its characters when decoding fails, while a value goes through the same fallback as unescape
console.log("parse fallback:", dump(parse("中=%zz", "&", ":")), dump(parse("k=%E4%B8%zz")));
console.log("parse sep/eq:", dump(parse("a=1;b=2", ";")), dump(parse("a:1;b:2", ";", ":")), dump(parse("a::1", "::", "::")), dump(parse("a=1&&b=2")));
console.log("parse defaults:", dump(parse("a=1", "", "")), dump(parse("a:b", "&", ":")));
const many: string[] = [];
for (let i = 0; i < 1005; i++) many.push("k" + i + "=v" + i);
const big = many.join("&");
console.log("parse maxKeys default:", Object.keys(parse(big)).length);
console.log("parse maxKeys 0:", Object.keys(parse(big, "&", "=", { maxKeys: 0 })).length);
console.log("parse maxKeys -3:", Object.keys(parse(big, "&", "=", { maxKeys: -3 })).length);
console.log("parse maxKeys 1.5:", Object.keys(parse(big, "&", "=", { maxKeys: 1.5 })).length);
console.log("parse maxKeys 3:", dump(parse("a=1&b=2&c=3&d=4", "&", "=", { maxKeys: 3 })));
console.log("parse maxKeys counts empty:", dump(parse("a=1&&b=2", "&", "=", { maxKeys: 2 })));
console.log("parse custom decode:", dump(parse("w=%D6%D0&x=2", "&", "=", { decodeURIComponent: (s: string) => s })));

// ---- stringify
console.log("stringify simple:", JSON.stringify(stringify({ foo: "bar", baz: "qux" })));
console.log("stringify array:", JSON.stringify(stringify({ foo: "bar", baz: ["qux", "quux"], corge: "" })));
console.log("stringify empty array:", JSON.stringify(stringify({ a: [], b: ["x", ""] })));
console.log("stringify scalars:", JSON.stringify(stringify({ a: 1, b: -0, c: true, d: false, e: null, f: undefined, g: 1e21, h: 0.1 + 0.2, i: -2 })));
// a value that is not a scalar or an array writes an empty value (the declared input type does not allow it, so the object is built dynamically)
const weird: Record<string, unknown> = { a: { b: 1 }, c: [2, true, null] };
console.log("stringify nested:", JSON.stringify(stringify(weird as qs.ParsedUrlQueryInput)));
console.log("stringify sep:", JSON.stringify(stringify({ a: 1, b: 2 }, ";", ":")), JSON.stringify(stringify({ a: 1 }, "", "")));
console.log("stringify escapes:", JSON.stringify(stringify({ "a b": "c d", "中": "文", "e+f": "g&h" })));
console.log("stringify no object:", JSON.stringify(stringify()), JSON.stringify(stringify(undefined)));
console.log("stringify custom encode:", JSON.stringify(stringify({ a: "x y" }, "&", "=", { encodeURIComponent: (s: string) => s })));

// ---- aliases and the namespace import
console.log("aliases:", encode === stringify, decode === parse);
console.log("namespace:", dump(qs.parse("p=1&q=2")), JSON.stringify(qs.stringify({ p: 1, q: 2 })), qs.escape("a b"), qs.unescape("a%20b"));

// ---- round trip
const round = "x=1&y=hello%20world&z=%E4%B8%AD";
console.log("round trip:", JSON.stringify(stringify(parse(round))), dump(parse(stringify(parse(round)))));
