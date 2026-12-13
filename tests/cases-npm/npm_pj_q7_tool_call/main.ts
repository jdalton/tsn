// Written following pi's parseToolCallArguments: only accept a JSON object; anything else gets {} with an error note.
import { parse } from "partial-json";

interface ToolArgs {
	command?: string;
	timeout?: number;
}

function describe(value: unknown): string {
	const args = value as ToolArgs;
	const command = args.command === undefined ? "<无>" : args.command;
	const timeout = args.timeout === undefined ? "<无>" : String(args.timeout);
	return "command=" + command + " timeout=" + timeout;
}

function parseToolCallArguments(json: string | undefined): string {
	if (json === undefined || json.trim().length === 0) return "空参数 -> command=<无> timeout=<无>";
	try {
		const parsed = parse(json) as unknown;
		if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
			return "不是对象 -> command=<无> timeout=<无> 说明=Tool arguments must be a JSON object";
		}
		return describe(parsed);
	} catch (error) {
		return "出错 -> command=<无> timeout=<无> 说明=" + (error instanceof Error ? error.message : String(error));
	}
}

console.log(parseToolCallArguments('{"command": "ls -la", "timeout": 10}'));
console.log(parseToolCallArguments('{"command": "ls -la", "timeout": 1'));
console.log(parseToolCallArguments('{"command": "ls -la"'));
console.log(parseToolCallArguments(""));
console.log(parseToolCallArguments(undefined));
console.log(parseToolCallArguments("   "));
console.log(parseToolCallArguments("[1, 2, 3]"));
console.log(parseToolCallArguments('"just a string"'));
console.log(parseToolCallArguments("42"));
console.log(parseToolCallArguments("null"));
console.log(parseToolCallArguments("nonsense("));

// A complete streaming process: from empty to complete, each step yields usable arguments
const stream = '{"command":"grep -rn TODO src","timeout":30}';
for (let cut = 0; cut <= stream.length; cut += 6) {
	console.log("第 " + String(cut) + " 字：" + parseToolCallArguments(stream.slice(0, cut)));
}
