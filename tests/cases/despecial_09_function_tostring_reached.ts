// tsn-expect-stop: TsnUnsupportedError: not supported by tsn: the source text of a function (Function.prototype.toString) (main.ts:5)
// Reaching Function.prototype.toString stops explicitly (codegen/evalstr.rs); what ran before it is kept.
class Point {}
console.log("before");
const text = Function.prototype.toString.call(Point as unknown as Function);
console.log(text.startsWith("class"));
