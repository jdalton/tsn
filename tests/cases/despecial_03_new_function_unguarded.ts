// tsn-expect-stop: TsnUnsupportedError: not supported by tsn: code generation from strings (new Function) (main.ts:5)
// An unguarded new Function stops explicitly where it runs (codegen/evalstr.rs); what ran before it is kept.
console.log("before");
const body = "return a * 2";
const f = new Function("a", body) as (a: number) => number;
console.log(f(21));
