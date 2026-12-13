// openai client.ts (pi's first-request path): `const isRawJSON = (JSON as typeof JSON & { isRawJSON?: … }).isRawJSON` and
// `Boolean.prototype.valueOf.call(value)` inside try/catch (observing a request body's `stream` field).
const isRawJSON = (JSON as typeof JSON & { isRawJSON?: (value: unknown) => value is { rawJSON: string } }).isRawJSON;
function probe(value: any): string {
  if (isRawJSON?.(value)) return "raw " + value.rawJSON;
  if (value !== null && typeof value === "object") {
    try {
      return "bool " + Boolean.prototype.valueOf.call(value);
    } catch (e) {
      return (e as Error).name + ": " + (e as Error).message;
    }
  }
  return "plain " + String(value);
}
console.log(probe({ rawJSON: "true" }), "|", probe({}), "|", probe(true), "|", probe(null), "|", typeof isRawJSON);
const anyv: any = true;
const sx: any = "x";
const n1: any = 1;
console.log(Boolean.prototype.valueOf.call(true), Boolean.prototype.valueOf.call(false), Boolean.prototype.valueOf.call(anyv));
console.log(Number.prototype.valueOf.call(4.5), String.prototype.valueOf.call("s"));
try {
  Number.prototype.valueOf.call(sx);
} catch (e) {
  console.log((e as Error).message);
}
try {
  String.prototype.valueOf.call(n1);
} catch (e) {
  console.log((e as Error).message);
}
