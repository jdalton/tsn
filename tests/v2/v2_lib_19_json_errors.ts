export {};
// JSON.parse errors: V8's messages (kind, position, line, column), catchable
const srcs = ["", "{bad", "[1,]", "[1 2]", '{"a" 1}', '{"a":1 "b":2}', '{"a":1,}', '{"a":1,"b"}', "tru", "nul", "-", "-a", "01", "1.", "1e", "1e+",
  '"abc', '"a\u0001"', '"\\x"', '"\\u12G4"', "1 2", "NaN", "undefined", "[object Object]", "Infinity", "{\n  \"a\": 1,\n  \"b\": x\n}",
  '"a" "b"', "[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,oops,16,17,18,19,20]", "abcdefghijklmnopqrstuvwxyz", '{"k": "\\u00e9", "n": [1, 2, {"z": null}]}  x',
  "\r\n\r\n  @", "[\"é\", ?]", '{"a":"b","c":12345678901234567890x}'];
for (const s of srcs) {
  try { console.log("ok", JSON.stringify(JSON.parse(s))); } catch (e: any) { console.log(e.constructor.name + ": " + e.message); }
}
