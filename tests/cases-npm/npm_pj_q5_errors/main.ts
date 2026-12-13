// Malformed JSON error handling: pi reports the error message verbatim back to the model, so the message text must be printable.
import { parse, PartialJSON, MalformedJSON } from "partial-json";

function attempt(label: string, text: string): void {
	try {
		const value = parse(text);
		console.log(label + " -> " + JSON.stringify(value));
	} catch (error) {
		const partial = error instanceof PartialJSON;
		const malformed = error instanceof MalformedJSON;
		const message = error instanceof Error ? error.message : String(error);
		console.log(label + " -> PartialJSON=" + String(partial) + " MalformedJSON=" + String(malformed) + " 信息=" + message);
	}
}

attempt("乱写", "wrong");
attempt("空串", "");
attempt("只有空格", "   ");
attempt("单个减号", "-");
attempt("对象少冒号", '{"a" 1}');
attempt("对象乱序", '{"a":1 "b":2}');
attempt("方括号对花括号", "{]");
attempt("花括号对方括号", "[}");
attempt("对象里没值", '{"a":}');
attempt("多了结尾", '{"a":1}}');
attempt("字符串里的坏转义", '{"a": "\\q"}');
attempt("字符串里的换行", '{"a": "line1\nline2"}');
attempt("不是 JSON 的函数调用", "getWeather(city='x')");

// The error message carries a position index, which pi splices into the tool result
try {
	parse("wrong");
} catch (error) {
	const message = error instanceof Error ? error.message : "";
	console.log("信息里有位置：" + String(message.indexOf("at position") !== -1));
	console.log("信息以 SyntaxError 开头：" + String(message.indexOf("SyntaxError") !== -1));
}

// What's thrown is really a subclass of Error (pi checks with instanceof Error)
try {
	parse("");
} catch (error) {
	console.log("是 Error：" + String(error instanceof Error));
	console.log("信息结尾是 is empty：" + String((error instanceof Error ? error.message : "").endsWith("is empty")));
}
