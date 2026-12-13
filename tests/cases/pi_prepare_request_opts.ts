// pi's ModelRuntime.prepareRequest: dynamic provider options cast to `StreamOptions & ModelsRequestTransforms`, a rest destructure
// drops transformHeaders, `"sessionId" in`, then the rest is spread into the provider options with auth fields added.
type KnownApi = "openai-completions" | "anthropic-messages";
type Api = KnownApi | (string & {});
type ProviderHeaders = Record<string, string>;
interface ProviderRequestOptions<TModel = Model<Api>> { signal?: AbortSignal; apiKey?: string; headers?: ProviderHeaders; env?: Record<string, string>; }
interface StreamOptions extends ProviderRequestOptions<Model<Api>> { maxTokens?: number; }
interface OpenAICompletionsOptions extends StreamOptions { reasoningEffort?: "low" | "medium" | "high"; toolChoice?: string; }
interface AnthropicOptions extends StreamOptions { thinkingBudget?: number; }
interface ApiOptionsMap { "openai-completions": OpenAICompletionsOptions; "anthropic-messages": AnthropicOptions; }
type ApiStreamOptions<TApi extends Api> = TApi extends keyof ApiOptionsMap ? ApiOptionsMap[TApi] : StreamOptions & Record<string, unknown>;
interface ModelsRequestTransforms { transformHeaders?: (headers: ProviderHeaders) => ProviderHeaders | Promise<ProviderHeaders>; }
type ModelsApiStreamOptions<TApi extends Api> = ApiStreamOptions<TApi> & ModelsRequestTransforms;
interface Model<TApi extends Api> { id: string; api: TApi; provider: string; baseUrl?: string; }
type AnyModel = Model<Api>;
interface Provider { stream(model: AnyModel, opts: StreamOptions): Promise<string>; }

function mergeHeaders(a: ProviderHeaders | undefined, b: ProviderHeaders | undefined): ProviderHeaders | undefined {
  if (!a) return b;
  if (!b) return a;
  return { ...a, ...b };
}

const openai: Provider = {
  async stream(model, opts) {
    const o = opts as OpenAICompletionsOptions;
    const body = { model: model.id, max_tokens: o.maxTokens, reasoning_effort: o.reasoningEffort, ...("extra_body" in opts ? { extra: (opts as Record<string, unknown>)["extra_body"] } : {}) };
    return `${model.provider} ${JSON.stringify(body)} headers=${JSON.stringify(opts.headers)} keys=${Object.keys(opts).join(",")}`;
  },
};

interface Models {
  stream<TApi extends Api>(model: Model<TApi>, options?: ModelsApiStreamOptions<TApi>): Promise<string>;
}

class Runtime implements Models {
  providers = new Map<string, Provider>([["openai", openai]]);
  private async prepareRequest<TModel extends AnyModel, TOptions extends ProviderRequestOptions<TModel> & ModelsRequestTransforms>(
    model: TModel, options: TOptions | undefined,
  ): Promise<{ provider: Provider; model: TModel; options: Omit<TOptions, "transformHeaders"> & ProviderRequestOptions<TModel> }> {
    const provider = this.providers.get(model.provider);
    if (!provider) throw new Error(`Unknown provider: ${model.provider}`);
    const auth = { apiKey: "sk-test", headers: { "x-auth": "1" } as ProviderHeaders, baseUrl: model.provider === "openai" ? "https://api.example" : undefined };
    const { transformHeaders, ...rawProviderOptions } = options ?? {};
    const providerOptions = rawProviderOptions as Omit<TOptions, "transformHeaders"> & ProviderRequestOptions<TModel>;
    const requestModel: TModel = auth.baseUrl ? { ...model, baseUrl: auth.baseUrl } : model;
    const sessionId = "sessionId" in providerOptions && typeof providerOptions.sessionId === "string" ? providerOptions.sessionId : undefined;
    let headers = mergeHeaders(mergeHeaders(sessionId ? { "x-session": sessionId } : undefined, auth.headers), providerOptions.headers);
    if (transformHeaders) headers = await transformHeaders(headers ?? {});
    const env = providerOptions.env ? { ...providerOptions.env } : undefined;
    return {
      provider,
      model: requestModel,
      options: { ...providerOptions, apiKey: providerOptions.apiKey ?? auth.apiKey, headers, env } as Omit<TOptions, "transformHeaders"> & ProviderRequestOptions<TModel>,
    };
  }

  async stream<TApi extends Api>(model: Model<TApi>, options?: ModelsApiStreamOptions<TApi>): Promise<string> {
    const prepared = await this.prepareRequest(model, options as (StreamOptions & ModelsRequestTransforms) | undefined);
    return prepared.provider.stream(prepared.model, prepared.options as ApiStreamOptions<TApi>);
  }
}

async function main() {
  const rt: Models = new Runtime();
  const m: Model<"openai-completions"> = { id: "deepseek-chat", api: "openai-completions", provider: "openai" };
  console.log(await rt.stream(m, { maxTokens: 64, reasoningEffort: "high" }));
  console.log(await rt.stream(m, { maxTokens: 8, transformHeaders: (h) => ({ ...h, "x-extra": "y" }) }));
  const custom: Model<"deepseek-x"> = { id: "ds", api: "deepseek-x", provider: "openai" };
  console.log(await rt.stream(custom, { sessionId: "s1", extra_body: { thinking: true }, maxTokens: 1 }));
  try { await rt.stream({ id: "z", api: "anthropic-messages", provider: "nope" }, {}); } catch (e) { console.log((e as Error).message); }
}
main();
