// pi-ai Models.applyAuth + streamSimple: generic options rest-destructured (`transformHeaders` dropped), spread with auth fields
// into `Omit<TOptions, "transformHeaders"> & ProviderRequestOptions<TModel>`, destructured from the awaited result and asserted
// to the provider's SimpleStreamOptions.
type ThinkingLevel = "minimal" | "low" | "medium" | "high";
interface Model<TApi extends string> { id: string; api: TApi; provider: string; baseUrl?: string; }
type AnyModel = Model<string>;
type ProviderHeaders = Record<string, string>;
interface ProviderRequestOptions<TModel = AnyModel> { signal?: AbortSignal; apiKey?: string; headers?: ProviderHeaders; env?: Record<string, string>; identity?: { name: string }; }
interface StreamOptions extends ProviderRequestOptions<AnyModel> { temperature?: number; maxTokens?: number; sessionId?: string; }
interface SimpleStreamOptions extends StreamOptions { reasoning?: ThinkingLevel; deferred?: boolean | { window?: "15m" | "1h" }; }
interface ModelsRequestTransforms { transformHeaders?: (headers: ProviderHeaders) => ProviderHeaders | Promise<ProviderHeaders>; }
type ModelsSimpleStreamOptions = SimpleStreamOptions & ModelsRequestTransforms;
type ModelsStreamOptions = StreamOptions & ModelsRequestTransforms;

interface ChatProvider {
  streamSimple(model: AnyModel, opts: SimpleStreamOptions): Promise<string>;
  stream(model: AnyModel, opts: StreamOptions): Promise<string>;
}

const provider: ChatProvider = {
  async streamSimple(model, opts) {
    return `simple ${model.id} ${opts.reasoning ?? "-"} ${JSON.stringify(opts)}`;
  },
  async stream(model, opts) {
    return `stream ${model.id} ${opts.maxTokens ?? "-"} ${JSON.stringify(opts)}`;
  },
};

function mergeHeaders(a?: ProviderHeaders, b?: ProviderHeaders): ProviderHeaders | undefined {
  if (!a) return b;
  if (!b) return a;
  return { ...a, ...b };
}

class Models {
  identity: { name: string } | undefined = { name: "pi" };

  private async applyAuth<TModel extends AnyModel, TOptions extends ProviderRequestOptions<TModel> & ModelsRequestTransforms>(
    model: TModel,
    options: TOptions | undefined,
  ): Promise<{ requestModel: TModel; requestOptions: Omit<TOptions, "transformHeaders"> & ProviderRequestOptions<TModel> }> {
    const auth = { apiKey: "sk", headers: { auth: "1" } as ProviderHeaders, baseUrl: model.provider === "x" ? "https://x" : undefined };
    const apiKey = options?.apiKey ?? auth.apiKey;
    const requestModel: TModel = auth.baseUrl ? { ...model, baseUrl: auth.baseUrl } : model;
    let headers = mergeHeaders(auth.headers, options?.headers);
    if (options?.transformHeaders) headers = await options.transformHeaders(headers ?? {});
    const env = options?.env ? { ...options.env } : undefined;
    const identity = this.identity;
    const { transformHeaders: _transformHeaders, ...providerOptions } = options ?? {};
    const requestOptions = {
      ...providerOptions,
      apiKey,
      headers,
      env,
      ...(identity === undefined ? {} : { identity }),
    } as Omit<TOptions, "transformHeaders"> & ProviderRequestOptions<TModel>;
    return { requestModel, requestOptions };
  }

  async streamSimple(model: AnyModel, options?: ModelsSimpleStreamOptions): Promise<string> {
    const { requestModel, requestOptions } = await this.applyAuth(model, options);
    return provider.streamSimple(requestModel, requestOptions as SimpleStreamOptions);
  }

  async stream(model: AnyModel, options?: ModelsStreamOptions): Promise<string> {
    const { requestModel, requestOptions } = await this.applyAuth(model, options);
    return provider.stream(requestModel, requestOptions as StreamOptions);
  }
}

async function main() {
  const m = new Models();
  const model: AnyModel = { id: "ds", api: "openai-completions", provider: "x" };
  console.log(await m.streamSimple(model, { reasoning: "high", maxTokens: 9 }));
  console.log(await m.streamSimple(model, { sessionId: "s", transformHeaders: (h) => ({ ...h, t: "1" }), deferred: { window: "1h" } }));
  console.log(await m.streamSimple({ id: "o", api: "a", provider: "y" }));
  console.log(await m.stream(model, { temperature: 0.2, apiKey: "mine" }));
  m.identity = undefined;
  console.log(await m.stream(model, {}));
}
main();
