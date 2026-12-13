// `Pick<ModelRegistry, "getAll" | "find" | "registerProvider">` of pi-coding-agent): a lib mapped type whose members are all the
// package's, so a dynamic value as a whole (codegen/barepkg.rs), without computing member types that reach another package's
// method-bearing types; and those types of pi-ai, a package stubbed only at a subpath (bun-oauth), are bare too: no stub
// implements its other declaration files (npmlib stub_covers_file). Was: "objects with methods are not supported yet: OAuthAuth" (the daemon: ProviderAuthInteraction),
// then "objects with methods whose property names are not identifiers": pi-ai's AssistantMessageEventStream (`[Symbol.asyncIterator]()`).
import { registerBunOAuthFlows } from "@earendil-works/pi-ai/bun-oauth";
import type { AssistantMessageEventStream } from "@earendil-works/pi-ai";
import type { ModelRegistry } from "fake-agent";

export function configure(registry: Pick<ModelRegistry, "getAll" | "find" | "registerProvider">, provider: string, headers?: Record<string, string>): number {
  if (registry.find(provider, "m1")) return 0;
  registry.registerProvider(provider, {
    baseUrl: "https://example.test",
    ...(headers ? { headers } : {}),
    models: [{ id: "m1", name: "M1" }],
  });
  return registry.getAll().length;
}

export function finish(stream: AssistantMessageEventStream | undefined): boolean {
  if (!stream) return false;
  stream.end();
  return true;
}

registerBunOAuthFlows();
console.log(finish(undefined));
console.log(typeof configure, "configured");
