// A model catalog decoded from JSON whose entries carry a `compat` object typed as a union with no discriminant field (pi's Model.compat:
// `TApi extends "anthropic-messages" ? AnthropicMessagesCompat : TApi extends "google-…" ? GoogleCompat : …`, which over a union of APIs
// is AnthropicMessagesCompat | GoogleCompat | …). A union group decoder cannot tell the members apart; tsn stopped at runtime when the
// catalog entry was read. Now the members become dynamic-shaped (plain objects read by name) and the entry decodes as in Node.
interface Fallback { provider: string; model: string; cost: { input: number; output: number } }
interface AnthropicCompat { forceAdaptiveThinking?: boolean; supportsStrictTools?: boolean; allowedFallbackModels?: Fallback[] }
interface GoogleCompat { thinkingFormat?: "budget" | "level"; supportsStrictTools?: boolean }
type Api = "anthropic-messages" | "google-generative-ai";
interface Model<A extends Api> {
  id: string;
  api: A;
  contextWindow: number;
  compat?: A extends "anthropic-messages" ? AnthropicCompat : A extends "google-generative-ai" ? GoogleCompat : never;
}
const text = '{"a":{"id":"a","api":"anthropic-messages","contextWindow":1000,"compat":{"forceAdaptiveThinking":true,"supportsStrictTools":true,' +
  '"allowedFallbackModels":[{"provider":"anthropic","model":"m2","cost":{"input":5,"output":25}}]}},' +
  '"g":{"id":"g","api":"google-generative-ai","contextWindow":2000,"compat":{"thinkingFormat":"level"}},"n":{"id":"n","api":"google-generative-ai","contextWindow":3}}';
const catalog = JSON.parse(text) as Record<string, Model<Api>>;
for (const k of Object.keys(catalog)) {
  const m = catalog[k];
  const c = m.compat;
  console.log(m.id, m.api, m.contextWindow, c === undefined ? "-" : String(c.supportsStrictTools), JSON.stringify(c));
}
const a = catalog["a"].compat as AnthropicCompat;
console.log(a.allowedFallbackModels?.map((f) => f.model + ":" + f.cost.output).join(","), a.forceAdaptiveThinking);
