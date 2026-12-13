// Headers.keys() / values() / entries() as iterators: stored, stepped with next(), spread, passed as an Iterable (pi's
// ai/src/api/headers.ts headersToRecord). lib/classes/fetch.ts generators + src/codegen/webiter.rs.
function headersToRecord(headers: Headers): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of headers.entries()) {
    result[key] = value;
  }
  return result;
}
const h = new Headers({ "X-A": "1", b: "2" });
h.append("c", "3");
console.log(JSON.stringify(headersToRecord(h)));
const it = h.keys();
const r1 = it.next();
console.log(r1.value, r1.done);
h.append("a", "0");
const rest: string[] = [];
for (const k of it) rest.push(k);
console.log(rest.join(","));
const arr = [...h.entries()];
console.log(JSON.stringify(arr), JSON.stringify(Object.fromEntries(h.entries())));
function first(i: Iterable<string>): string {
  for (const x of i) return x;
  return "";
}
console.log(first(h.values()));
const ks: string[] = [];
for (const [k] of h) ks.push(k);
console.log(ks.join(","));
