// ImportMeta in a signature only (jiti's options type in pi's extensions/loader.ts): no ImportMeta value can exist, so the type is a
// dynamic value and the code compiles (src/codegen/novalue.rs); import.meta.url stays a compile-time string.
interface Opts { importMeta?: ImportMeta; name: string }
function make(o: Opts): string { return o.importMeta ? "meta" : o.name; }
console.log(make({ name: "x" }), import.meta.url.startsWith("file://"));
