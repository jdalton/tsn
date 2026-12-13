// tsn-lib: ES2024
// Headers (undici, through @types/node's global `interface Headers extends _Headers`) written in a union with a plain object
// type (openai's HeadersLike = Headers | NullableHeaders | …): Headers must stay the built-in class, not join a union group.
type NullableHeaders = { values: Headers; nulls: string[] };
type HeadersLike = Headers | NullableHeaders | undefined;
function headersToRecord(headers: Headers): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of headers.entries()) result[key] = value;
  return result;
}
function flat(h: HeadersLike): Record<string, string> {
  if (h === undefined) return {};
  if (h instanceof Headers) return headersToRecord(h);
  const r = headersToRecord(h.values);
  for (const n of h.nulls) r[n] = "(null)";
  return r;
}
const h = new Headers({ a: "1", "X-B": "2" });
h.append("a", "3");
console.log(JSON.stringify(flat(h)), JSON.stringify(flat({ values: h, nulls: ["z"] })), JSON.stringify(flat(undefined)));
