// A fixed-shape object passed to a read-only Record parameter is copied into a dictionary when the callee only reads it
// (codegen/facts_param.rs param_use): truthiness tests and destructuring are reads, too.
function readOpts(opts: Record<string, unknown>): string {
  if (!opts) return "none";
  const { a, b } = opts;
  return typeof a === "number" ? `${a}:${String(b)}:${"a" in opts}` : "bad";
}
const o = { a: 5, b: "x" };
console.log(readOpts(o));
console.log(readOpts({ a: 7, b: true }));
function keep(opts: Record<string, unknown>, out: Record<string, unknown>[]): void { out.push(opts); }
const kept: Record<string, unknown>[] = [];
keep({ a: 1 }, kept);
console.log(kept.length, kept[0].a);
