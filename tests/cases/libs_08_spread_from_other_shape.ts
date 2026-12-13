// superstruct's toFailure: `result: string | boolean | Partial<Failure>` is narrowed to an object and then spread into a new object (`{ value, type, ..., ...result, message }`).
// This only pins down this writing; the layer where "result holds another fixed-field object, and decoding no longer outputs it again to compare keys"
// (tsn_dec_lost in rt/tsn_json.h) could not be reduced to a small case, so it is covered by superstruct itself in the library regressions.
interface Failure { value: unknown; type: string; refinement: string | undefined; path: string[]; message: string }
function toFailure(result: string | boolean | Partial<Failure>, type: string, path: string[], value: unknown): Failure | undefined {
  if (result === true) {
    return;
  } else if (result === false) {
    result = {};
  } else if (typeof result === "string") {
    result = { message: result };
  }
  const { refinement, message = `Expected a value of type \`${type}\`${refinement ? ` with refinement \`${refinement}\`` : ""}` } = result;
  return { value, type, refinement, path, ...result, message };
}
function* toFailures(result: boolean | string | Partial<Failure> | Iterable<boolean | string | Partial<Failure>>, type: string, value: unknown): IterableIterator<Failure> {
  const rs = typeof result === "object" && Symbol.iterator in result ? result : [result as boolean | string | Partial<Failure>];
  for (const r of rs) {
    const f = toFailure(r, type, ["a"], value);
    if (f) yield f;
  }
}
function show(f: Failure): string {
  return f.type + "|" + String(f.refinement) + "|" + f.path.join(".") + "|" + f.message + "|" + String(f.value);
}
const inner: Failure = { message: "inner failed", value: 1, type: "inner", path: ["x", "y"], refinement: "size" };
for (const f of toFailures(false, "string", 3)) console.log(show(f));
for (const f of toFailures("custom", "number", "s")) console.log(show(f));
for (const f of toFailures({ refinement: "min" }, "number", 0)) console.log(show(f));
for (const f of toFailures([inner, true, "two"], "object", null)) console.log(show(f));
