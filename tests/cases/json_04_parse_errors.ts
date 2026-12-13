// Testing JSON.parse on invalid input: throws SyntaxError, which can be caught by try/catch, along with message and name.
function attempt(text: string): string {
  try {
    const v: unknown = JSON.parse(text);
    return "ok " + JSON.stringify(v);
  } catch (e) {
    if (e instanceof SyntaxError) return "SyntaxError: " + e.message;
    return "other error";
  }
}

const bad: string[] = [
  "", " ", "abc", "{", "[", "}", "]", ",", ":", "'", "{'a':1}", "{a:1}", "{1:2}",
  '{"a"', '{"a":', '{"a":1', '{"a":1,', '{"a":1,}', '{"a" 1}', '{"a":1 "b":2}', '{"a":}', "{,}", '{"a":1,,}', '{"a":1,"a"}',
  "[1,]", "[1 2]", "[,]", "[1,2", "[1,", "[true", "[true x", '[1,"a" "b"]',
  "01", "00", "-01", "1.", "0.", ".5", "-", "-a", "- 1", "+1", "1e", "1e+", "1.5e", "1.5E-", "1ee", "1.e5", "0x10", "1_000",
  "tru", "nul", "fals", "n", "trux", "falsy", "truex", "nulll", "tr1", 'tr"', "TRUE", "True", "true false", "1 2", "true,", "null}",
  '"abc', '"a\\x"', '"\\u12"', '"\\u12G4"', '"\\u', '"\\u123', '"\\', '"abc\\', '"a\nb"', '"a\tb"',
  "NaN", "Infinity", "-Infinity", "undefined", "[object Object]", " NaN", "NaN ", "-NaN",
  '{"a":1}}', "[]]", "{}{}", "[1]\n\n x", "\n\n\n  [1,\n 2,\n x]", '{"a":truE}',
  "[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,x]", "[1,2,3,4,5,6,7,8,9,10,11,x,1,2,3,4,5,6,7,8,9,10]", "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
  "12345678901234567890x", '{"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa": tru}',
];
let failures = 0;
for (const t of bad) {
  const r = attempt(t);
  if (!r.startsWith("ok")) failures++;
  console.log(JSON.stringify(t), "=>", r);
}
console.log("failures", failures, "of", bad.length);

try {
  JSON.parse("{oops}");
  console.log("not reached");
} catch (e) {
  console.log(e instanceof SyntaxError, e instanceof Error, (e as Error).name, (e as Error).message);
  console.log(String(e));
}
