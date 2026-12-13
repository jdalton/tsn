// Parse an object while receiving: parse once per added chunk, to see the fields already obtained (typical usage for streamed arguments).
import { parse } from "partial-json";

interface FileEdit {
	file_path?: string;
	content?: string;
	line?: number;
}

const pieces: string[] = [
	"{",
	'"file_path"',
	":",
	'"src/main.ts"',
	",",
	'"content"',
	":",
	'"第一行',
	"\\n第二行",
	'"',
	",",
	'"line"',
	":",
	"42",
	"}",
];

let text = "";
for (const piece of pieces) {
	text = text + piece;
	const parsed = parse(text) as FileEdit;
	const path = parsed.file_path === undefined ? "<无>" : parsed.file_path;
	const content = parsed.content === undefined ? "<无>" : parsed.content.split("\n").join("\\n");
	const line = parsed.line === undefined ? "<无>" : String(parsed.line);
	console.log("[" + text + "] -> path=" + path + " content=" + content + " line=" + line);
}

// A complete object must also match JSON.parse
const complete = '{"file_path":"a.ts","content":"x","line":1}';
const fromShim = parse(complete) as FileEdit;
const fromJson = JSON.parse(complete) as FileEdit;
console.log("和无损解析一致：" + String(fromShim.file_path === fromJson.file_path && fromShim.line === fromJson.line));

// Empty object, only braces, only a key
console.log("空对象字段数：path " + String((parse("{}") as FileEdit).file_path === undefined));
console.log("只有花括号：path " + String((parse("{") as FileEdit).file_path === undefined));
console.log("只有键：path " + String((parse('{"file_path"') as FileEdit).file_path === undefined));
console.log("键和冒号：path " + String((parse('{"file_path":') as FileEdit).file_path === undefined));
