// Stream-parse an array: the tool call's edits list arrives one by one, parse once per arrival.
import { parse } from "partial-json";

interface Edit {
	oldText?: string;
	newText?: string;
}

const full = '[{"oldText":"a","newText":"b"},{"oldText":"c","newText":"d"}]';
for (let cut = 1; cut <= full.length; cut += 3) {
	const parsed = parse(full.slice(0, cut)) as Edit[];
	console.log("截到 " + String(cut) + " 字：" + String(parsed.length) + " 个 [" + parsed.map((e) => (e.oldText === undefined ? "?" : e.oldText)).join(",") + "]");
}

// On an empty string the original library throws directly ("is empty"); pi checks for empty first before calling in
let emptyThrew = false;
try {
	parse("");
} catch (error) {
	emptyThrew = true;
}
console.log("空串直接解析会抛错 " + String(emptyThrew));

// Nested arrays
const nested = "[[1,2],[3,4],[5";
const nestedParsed = parse(nested) as number[][];
console.log("嵌套段数 " + String(nestedParsed.length) + " 最后一段 " + String(nestedParsed[nestedParsed.length - 1].length));
console.log("第一段 " + nestedParsed[0].join("-"));

// An array mixing various values
const mixed = parse('["x", 1, true, null, 1.5') as unknown[];
console.log("混合数组长度 " + String(mixed.length));
console.log("第二个是数字 " + String(typeof mixed[1] === "number"));
console.log("第三个是布尔 " + String(mixed[2] === true));
console.log("第四个是 null " + String(mixed[3] === null));

// Empty array and unclosed empty array
console.log("空数组长度 " + String((parse("[]") as unknown[]).length));
console.log("未闭合空数组长度 " + String((parse("[") as unknown[]).length));
console.log("只有逗号长度 " + String((parse("[,") as unknown[]).length + 1));
