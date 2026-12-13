// @google/genai's ApiClient.patchHttpOptions: `patched[key] = { ...patched[key], ...value }` for each `Object.entries(requestHttpOptions)`
// value whose typeof is "object"; pi passes `httpOptions.headers` as a Record<string, string>. Held in a dynamic value, that record is a
// typed dictionary (not a dictionary of dynamic values), and spreading it stopped with "展开这种动态值还不支持".
interface HttpOptions { baseUrl?: string; apiVersion?: string; headers?: Record<string, string>; timeout?: number }

function patch(base: HttpOptions, req: HttpOptions): HttpOptions {
  const patched = JSON.parse(JSON.stringify(base)) as HttpOptions;
  for (const [key, value] of Object.entries(req)) {
    if (typeof value === "object") {
      // @ts-expect-error indexing HttpOptions by a string key, as the SDK does
      patched[key] = { ...patched[key], ...value };
    } else if (value !== undefined) {
      // @ts-expect-error same
      patched[key] = value;
    }
  }
  return patched;
}

const headers: Record<string, string> = { "user-agent": "pi/1.0", "x-goog-api-key": "AIza-test", "2": "num-like" };
const r = patch({ baseUrl: "https://g", headers: { "x-base": "b", "user-agent": "sdk" } }, { headers, baseUrl: "http://127.0.0.1:1", apiVersion: "" });
console.log(JSON.stringify(r));
const any: unknown = headers;
console.log(JSON.stringify({ a: 1, ...(any as object) }));
