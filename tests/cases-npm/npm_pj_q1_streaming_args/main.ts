// Written following pi's parseStreamingJson (ai/src/utils/json-parse.ts): complete JSON goes through JSON.parse,
// truncated goes through partial-json's parse, the outermost wraps it in "return an empty object on error".
import { parse as partialParse } from "partial-json";

interface ToolArgs {
	path?: string;
	oldText?: string;
	newText?: string;
	timeout?: number;
	edits?: string[];
}

function parseJsonWithRepair(text: string): ToolArgs {
	try {
		return JSON.parse(text) as ToolArgs;
	} catch (error) {
		throw error;
	}
}

function parseStreamingJson(partialJson: string | undefined): ToolArgs {
	if (!partialJson || partialJson.trim() === "") return {};
	try {
		return parseJsonWithRepair(partialJson);
	} catch (error) {
		try {
			const result = partialParse(partialJson) as ToolArgs | null;
			return result === null || result === undefined ? {} : result;
		} catch (inner) {
			return {};
		}
	}
}

function line(label: string, args: ToolArgs): void {
	const path = args.path === undefined ? "<无>" : args.path;
	const oldText = args.oldText === undefined ? "<无>" : args.oldText.split("\n").join("\\n");
	const newText = args.newText === undefined ? "<无>" : args.newText.split("\n").join("\\n");
	const timeout = args.timeout === undefined ? "<无>" : String(args.timeout);
	const edits = args.edits === undefined ? "<无>" : String(args.edits.length);
	console.log(label + " path=" + path + " old=" + oldText + " new=" + newText + " timeout=" + timeout + " edits=" + edits);
}

// Streaming receives different prefixes of the same tool call
const full = '{"path":"src/app.ts","oldText":"const a = 1;\\n","newText":"const a = 2;\\n","timeout":30}';
for (let cut = 0; cut <= full.length; cut += 5) {
	line("截到 " + String(cut) + " 字", parseStreamingJson(full.slice(0, cut)));
}
line("完整", parseStreamingJson(full));

// Empty and whitespace-only
line("空串", parseStreamingJson(""));
line("空白", parseStreamingJson("   "));
line("undefined", parseStreamingJson(undefined));

// When it can't be parsed at all, fall back to an empty object, don't throw
line("垃圾输入", parseStreamingJson("this is not json"));
line("半截垃圾", parseStreamingJson("{\"path\": "));

// The edit list inside an array
const editsJson = '{"edits":["第一个","第二个","第三个"]}';
for (let cut = 0; cut <= editsJson.length; cut += 4) {
	line("编辑列表截到 " + String(cut), parseStreamingJson(editsJson.slice(0, cut)));
}
