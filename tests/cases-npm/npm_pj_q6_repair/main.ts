// Written following pi's repairJson: first repair broken string literals (control characters, illegal escapes), then hand to partial-json.
import { parse } from "partial-json";

const VALID_JSON_ESCAPES = ['"', "\\", "/", "b", "f", "n", "r", "t"];

function isControlCharacter(char: string): boolean {
	const codePoint = char.codePointAt(0);
	return codePoint !== undefined && codePoint >= 0 && codePoint <= 31;
}

function escapeControlCharacter(char: string): string {
	const code = char.codePointAt(0);
	const hex = code === undefined ? "0000" : code.toString(16).padStart(4, "0");
	return "\\u" + hex;
}

function repairJson(json: string): string {
	let repaired = "";
	let inString = false;
	for (let index = 0; index < json.length; index++) {
		const char = json[index];
		if (!inString) {
			repaired += char;
			if (char === '"') inString = true;
			continue;
		}
		if (char === '"') {
			repaired += char;
			inString = false;
			continue;
		}
		if (char === "\\") {
			const nextChar = json[index + 1];
			if (nextChar === undefined) {
				repaired += "\\\\";
				continue;
			}
			if (nextChar === "u") {
				const digits = json.slice(index + 2, index + 6);
				if (/^[0-9a-fA-F]{4}$/.test(digits)) {
					repaired += "\\u" + digits;
					index += 5;
					continue;
				}
			}
			let ok = false;
			for (const allowed of VALID_JSON_ESCAPES) {
				if (allowed === nextChar) ok = true;
			}
			if (ok) {
				repaired += "\\" + nextChar;
				index += 1;
				continue;
			}
			repaired += "\\\\";
			continue;
		}
		repaired += isControlCharacter(char) ? escapeControlCharacter(char) : char;
	}
	return repaired;
}

function tryParse(label: string, text: string): void {
	let repaired = text;
	try {
		repaired = repairJson(text);
	} catch (error) {
		console.log(label + " 修不了");
	}
	console.log(label + " 修完：" + repaired.split("\n").join("\\n"));
	try {
		const value = parse(repaired);
		console.log(label + " 解析：" + JSON.stringify(value));
	} catch (error) {
		console.log(label + " 还是解析不了");
	}
}

tryParse("换行嵌在字符串里", '{"a": "line1\nline2"}');
tryParse("制表符嵌在字符串里", '{"a": "x\ty"}');
tryParse("坏转义", '{"a": "\\q"}');
tryParse("缺两位的 unicode 转义", '{"a": "\\u12"}');
tryParse("正常转义", '{"a": "\\n\\t\\\\"}');
tryParse("路径反斜杠", '{"path": "C:\\Users\\x"}');
tryParse("截断在中途", '{"a": "abc\\');

// pi's parseToolCallArguments idea: if it can't be fully parsed, retry with the repaired text
function parseArguments(json: string): string {
	try {
		const parsed = JSON.parse(json) as { path?: string };
		return "直接解析成功 path=" + (parsed.path === undefined ? "<无>" : parsed.path);
	} catch (error) {
		try {
			const parsed = parse(repairJson(json)) as { path?: string };
			return "修完解析成功 path=" + (parsed.path === undefined ? "<无>" : parsed.path);
		} catch (inner) {
			return "两个都不行";
		}
	}
}
console.log(parseArguments('{"path": "a.ts"}'));
console.log(parseArguments('{"path": "a\t.ts"}'));
console.log(parseArguments('{"path": "a\\q.ts"}'));
console.log(parseArguments('{"path": "a.ts"'));
