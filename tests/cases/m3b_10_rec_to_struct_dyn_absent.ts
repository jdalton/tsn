// openai client.ts constructor (npm_openai_01_stream): `resolveDataResidency(clientOptions)` with clientOptions held as a dictionary
// of dynamic values and the parameter a struct whose optional properties are dynamic values (`apiKey?: string | ApiKeySetter | null`).
// A key the dictionary does not have reads as undefined, as in JS; it stopped with "read a key the object does not have".
type Setter = () => string;
interface Opts {
  apiKey?: string | Setter | null | undefined;
  baseURL?: string | null | undefined;
  provider?: { name: string } | Setter | undefined;
  extra?: number;
}
function residency(o: Pick<Opts, "apiKey" | "baseURL" | "provider">): string {
  const k = o.apiKey;
  const p = o.provider;
  return `${typeof k === "function" ? k() : String(k)}|${o.baseURL ?? "default"}|${p === undefined ? "none" : typeof p === "function" ? p() : p.name}`;
}
function make(opts: Opts = {}): string {
  const conflicting = (["apiKey", "baseURL", "extra"] as const).filter((key) => opts[key] != null);
  return residency(opts) + " " + conflicting.join(",");
}
console.log(make());
console.log(make({ apiKey: "k1", extra: 2 }));
console.log(make({ apiKey: () => "fn", baseURL: "http://x", provider: { name: "az" } }));
console.log(make({ baseURL: null, provider: () => "pf" }));
// the options built as a dictionary (a spread of a dictionary, then typed as the options)
function normalize(o: Opts): Opts {
  const rec: Record<string, unknown> = { ...o };
  for (const k of Object.keys(rec)) if (rec[k] === undefined) delete rec[k];
  return rec as Opts;
}
console.log(make(normalize({ baseURL: "http://y" })));
console.log(make(normalize({ apiKey: "k2", provider: { name: "p2" } })));
