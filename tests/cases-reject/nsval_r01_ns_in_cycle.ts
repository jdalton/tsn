// expect-error: used inside an import cycle
// A module that imports its own namespace and reads it as a value during its top level: Node's namespace is live
// (LIMIT is still in its TDZ when `self` is first read through describe()); a snapshot of the exports would be silently wrong.
import * as self from "./main.js";

function describe(m: { LIMIT: number }): string {
	return "limit:" + String(m.LIMIT);
}

let early = "";
try {
	early = describe(self);
} catch (e) {
	early = "tdz";
}
export const LIMIT = 10;
console.log(early, describe(self));
