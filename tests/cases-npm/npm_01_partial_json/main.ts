// Following pi's ai/src/utils/json-parse.ts: streamed tool arguments are incomplete JSON; use partial-json's parse to extract the part that can be parsed.
import { parse as partialParse, Allow } from "partial-json";

const 片段 = ['{"path": "/tmp/a.ts", "content": "hel', '{"a": [1, 2, {"b": tr', '[1, 2', '{"x": "y"}', '"abc', '{"n": 12.5e'];
for (const s of 片段) {
  console.log(JSON.stringify(partialParse(s)));
}
console.log(JSON.stringify(partialParse('{"a": "xy', Allow.OBJ)));
console.log(JSON.stringify(partialParse('[1, "ab', Allow.ARR | Allow.STR)));
try {
  partialParse('{"a": "xy', Allow.NUM);
  console.log("没有抛出");
} catch (e) {
  console.log("抛出了");
}
