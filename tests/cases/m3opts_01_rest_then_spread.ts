// pi's ModelRuntime.streamSimple (virtual model route): `const { apiKey, headers, env, ...rest } = options ?? {}`, then the rest is
// spread into new options with credentials and overrides; the provider enumerates the keys it got (order as in Node).
interface ProviderRequestOptions { signal?: AbortSignal; apiKey?: string; headers?: Record<string, string>; env?: Record<string, string>; }
interface StreamOptions extends ProviderRequestOptions { maxTokens?: number; temperature?: number; sessionId?: string; }
interface SimpleStreamOptions extends StreamOptions { reasoning?: "low" | "medium" | "high"; }

function streamSimple(model: string, options?: SimpleStreamOptions): string {
  return `${model} keys=${Object.keys(options ?? {}).join(",")} json=${JSON.stringify(options)}`;
}

function route(sameProvider: boolean, options?: SimpleStreamOptions): string {
  const limit = 32;
  const maxTokens = options?.maxTokens && limit > 0 ? Math.min(options.maxTokens, limit) : options?.maxTokens;
  const reasoning = sameProvider ? options?.reasoning : undefined;
  const { apiKey, headers, env, ...rest } = options ?? {};
  const auth = sameProvider ? { apiKey, headers, env } : {};
  return streamSimple("routed", { ...rest, ...auth, maxTokens, reasoning });
}

console.log(route(true, { temperature: 0.5, apiKey: "k", maxTokens: 100, reasoning: "high", sessionId: "s" }));
console.log(route(false, { sessionId: "s2", headers: { a: "b" }, maxTokens: 8 }));
console.log(route(true));
console.log(route(false, {}));
