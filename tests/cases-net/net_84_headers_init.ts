// A variable typed HeadersInit handed to new Headers; spreading to merge request headers; Object.fromEntries(headers / headers.entries()); forEach.
// HeadersInit is not a global name in declarations without the DOM library: take it from Headers' constructor parameter.
type HInit = ConstructorParameters<typeof Headers>[0];
function buildHeaders(extra?: HInit): Headers {
  const h = new Headers(extra);
  h.set("x-sdk", "tsn");
  return h;
}
const defaults: Record<string, string> = { accept: "application/json" };
async function main(): Promise<void> {
  console.log([...buildHeaders({ a: "1" })].join(";"));
  console.log([...buildHeaders([["b", "2"]])].join(";"));
  console.log([...buildHeaders()].join(";"));
  const merged = { ...defaults, "x-extra": "e" };
  const r = new Response("x", { headers: merged });
  console.log(r.headers.get("accept"), r.headers.get("x-extra"));
  const obj = Object.fromEntries(r.headers.entries());
  console.log(JSON.stringify(obj));
  const all: Record<string, string> = {};
  r.headers.forEach((v, k) => { all[k] = v; });
  console.log(Object.keys(all).join(","));
  const res = new Response("y", { status: 404, statusText: "Nope" });
  if (!res.ok) console.log(`HTTP ${res.status} ${res.statusText}: ${await res.text()}`);
}
main();
