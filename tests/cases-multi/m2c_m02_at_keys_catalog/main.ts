// pi's cloudflare-workers-ai.models.ts: ChatModelCatalog<typeof values, "cf"> where every model id starts with "@cf/".
// Keys containing '@' are ordinary string keys (only checker-internal "\x7f@…" names are symbol keys).
import values from "./data.json" with { type: "json" };
import { type ChatModelCatalog, flattenChatModelCatalog } from "./catalog.ts";

export const CF_MODELS: ChatModelCatalog<typeof values, "cf"> = flattenChatModelCatalog("cf", values);
const ALL = { cf: CF_MODELS };
const m = CF_MODELS["@cf/meta/llama-4"];
console.log(m.id, m.name, m.api, m.reasoning, m.contextWindow, m.provider);
for (const [id, model] of Object.entries(ALL.cf)) console.log(id, model.name, model.contextWindow);
console.log(Object.keys(CF_MODELS).join(","));
const at: { "@scope/pkg": number; plain: number } = { "@scope/pkg": 1, plain: 2 };
console.log(at["@scope/pkg"] + at.plain, JSON.stringify(at));
