// 库：esnext
// Without the DOM library (pi's setup) fetch's Response is undici's `interface Response`, whose methods are function-typed properties.
// In a union with an object type (openai's uploads / pagination types) it used to join the union group as a plain struct, so the global
// fetch (returning tsn's lib Response class) could not become the SDK's `Fetch` (internal/shims.ts getDefaultFetch: `return fetch as any`).
type Fetch = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;
type Item = Response | { file_id: string; id: string };
function describe(x: Item): string {
  return x instanceof Response ? `response ${x.status}` : `file ${x.file_id}`;
}
function getDefaultFetch(): Fetch {
  if (typeof fetch !== "undefined") {
    return fetch as any;
  }
  throw new Error("no fetch");
}
const f = getDefaultFetch();
console.log(typeof f, describe({ file_id: "f1", id: "i1" }), describe(new Response("hi", { status: 201 })));
