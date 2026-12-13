// Use Allow to control "which types may be parsed only halfway", compared against pi's default of allowing all.
import { parse, Allow, PartialJSON } from "partial-json";

function attempt(label: string, text: string, allow: number): void {
	try {
		const value = parse(text, allow);
		console.log(label + " -> " + JSON.stringify(value));
	} catch (error) {
		const isPartial = error instanceof PartialJSON;
		console.log(label + " -> 抛错 是否 PartialJSON=" + String(isPartial));
	}
}

// Default: all allowed
attempt("默认 字符串截断", '{"key": "v', Allow.ALL);
// Allow only partial objects, not partial strings
attempt("只允许对象", '{"key": "v', Allow.OBJ);
attempt("只允许对象（字符串完整）", '{"key": "value"', Allow.OBJ);
// Allow only partial arrays
attempt("只允许数组", '[{"a": 1, "b": 2}, {"a": 3,', Allow.ARR);
// Not allow partial strings
attempt("不许字符串", '["complete string", "incompl', 511 - Allow.STR);
// Numbers: by default 123. is allowed; throws when disallowed
attempt("允许数字", '{"n": 123.', Allow.ALL);
attempt("不许数字", '{"n": 123.', 511 - Allow.NUM);
// Various "half literals"
attempt("半个 null", "nu", Allow.ALL);
attempt("半个 true", "tr", Allow.ALL);
attempt("半个 false", "fa", Allow.ALL);
attempt("半个 NaN", "Na", Allow.ALL);
attempt("半个 Infinity", "Inf", Allow.ALL);
attempt("半个 -Infinity", "-Inf", Allow.ALL);
attempt("半个 null 但不许", "nu", 511 - Allow.NULL);
attempt("半个 NaN 但不许", "Na", 511 - Allow.NAN);

// The numeric values of common constants (consistent with the original library)
console.log("ALL=" + String(Allow.ALL) + " ATOM=" + String(Allow.ATOM) + " COLLECTION=" + String(Allow.COLLECTION));
console.log("SPECIAL=" + String(Allow.SPECIAL) + " INF=" + String(Allow.INF) + " STR=" + String(Allow.STR));
