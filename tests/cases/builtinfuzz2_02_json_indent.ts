// JSON.stringify's third argument (the indent): V8 takes the string through String::Utf8Value, so the indent stops at the first
// NUL code unit while the output is still pretty-printed (Node: `JSON.stringify({a:1}, null, "\u0000x")` breaks the lines and
// indents nothing). tsn used to write the NUL bytes into the output instead. Everything else about the argument is here too: at
// most 10 UTF-16 units (a surrogate pair counts as 2), tab/newline/U+0001/U+00A0 used as-is, numbers (integer part, at most 10
// spaces, 0 < n < 1 breaks lines with an empty indent), and the values that mean "no indent" (0, -0, NaN, true, an array).
const codes = (s: any): string => {
  let o = "";
  for (let i = 0; i < s.length; i++) { if (i > 0) o += ","; o += "" + s.charCodeAt(i); }
  return o;
};
const v: any = { a: 1, b: { c: 2 }, d: [3, { e: 4 }] };
for (const g of ["\u0000", "\u0000x", "x\u0000", "x", "\u0001", "\t", "\n", "\r", "\u00a0", " ", "", "abcdefghij",
  "abcdefghijk", "0123456789ab", "\ud83d\ude00", "\ud800", "[\u0000]"]) {
  console.log(codes(g) + " => " + codes(JSON.stringify(v, null, g)));
}
for (const n of [0, -0, 1, 2, 3.9, 10, 11, 1e21, -1, NaN, Infinity, 0.5]) {
  console.log("num " + n + " => " + codes(JSON.stringify(v, null, n)));
}
const others: any[] = [true, false, null, undefined, [1, 2], { length: 3 }];
for (const o of others) console.log("other => " + codes(JSON.stringify(v, null, o)));
// a replacer function and the indent together, and the indent as a dynamic value (any)
console.log(codes(JSON.stringify(v, function (k: any, x: any) { return x; }, "\u0000 ")));
const dyn: any = "\u0000";
console.log(codes(JSON.stringify(v, null, dyn)));
console.log(codes(JSON.stringify([1, 2], null, " ")));
