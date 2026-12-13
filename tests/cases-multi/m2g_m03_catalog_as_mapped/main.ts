// pi's model-catalog.ts / azure.models.ts: `flatten(groups, "chat") as ChatModelCatalog<typeof values, "azure">`, a fresh
// dictionary of `object` asserted to a mapped type over a JSON module's keys (a dictionary of models). Used to stop at module
// init with "Rec<Dyn> -> Rec<Rec<Dyn>> conversion not supported".
import values from "./data.json" with { type: "json" };

type Api = "openai-responses" | "openai-completions";
type ModelType = "chat" | "image";
interface Model<TApi extends Api> {
  id: string;
  name: string;
  api: TApi;
  provider: string;
  contextWindow: number;
  input: ("text" | "image")[];
  cost: { input: number; output: number };
  compat?: { supportsStore?: boolean };
}
type ModelGroups = Record<string, Record<string, object>>;
type ModelKey<TGroups extends ModelGroups> = { [TApi in keyof TGroups]: keyof TGroups[TApi] }[keyof TGroups] & string;
type KeyForType<TGroups extends ModelGroups, TType extends ModelType> = Extract<ModelKey<TGroups>, `${TType}:${string}`>;
type ModelId<TKey extends string> = TKey extends `${ModelType}:${infer TModelId}` ? TModelId : never;
type ApiForKey<TGroups extends ModelGroups, TKey extends ModelKey<TGroups>> = {
  [TApi in keyof TGroups]: TKey extends keyof TGroups[TApi] ? TApi : never;
}[keyof TGroups];
type ChatModelCatalog<TGroups extends ModelGroups, TProvider extends string> = {
  [TKey in KeyForType<TGroups, "chat"> as ModelId<TKey>]: Model<ApiForKey<TGroups, TKey> & Api> & {
    id: ModelId<TKey>;
    provider: TProvider;
  };
};

function flattenModelCatalog(groups: ModelGroups, type: ModelType): Record<string, object> {
  return Object.fromEntries(
    Object.values(groups)
      .flatMap((models) => Object.values(models))
      .filter((model) => (model as { type?: unknown }).type === type)
      .map((model) => [(model as { id: string }).id, model]),
  );
}
function flattenChatModelCatalog<const TProvider extends string, const TGroups extends ModelGroups>(
  _provider: TProvider,
  groups: TGroups,
): ChatModelCatalog<TGroups, TProvider> {
  return flattenModelCatalog(groups, "chat") as ChatModelCatalog<TGroups, TProvider>;
}

const MODELS: ChatModelCatalog<typeof values, "azure"> = flattenChatModelCatalog("azure", values);
console.log(Object.keys(MODELS).join(","));
const all = Object.values(MODELS);
for (const m of all) console.log(m.id, m.name, m.api, m.contextWindow, m.cost.output, m.compat?.supportsStore);
console.log(MODELS["gpt-3.1"].name, JSON.stringify(MODELS["gpt-2.1"]));
// pi compares shapeless values by identity and writes dictionaries of dictionaries elsewhere: a non-fresh copy would be refused
const u1: unknown = MODELS;
const u2: unknown = values;
console.log(u1 === u2);
const registry: Record<string, Record<string, unknown>> = {};
registry[String(all.length)] = { n: 1 };
console.log(JSON.stringify(registry));
