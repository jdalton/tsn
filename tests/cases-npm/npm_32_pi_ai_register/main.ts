// (lib/npm/@earendil-works/pi-ai/{bun-oauth,lazy-bedrock-provider}.ts) do nothing: pi-ai's registry is not part of a tsn program
// (pi-ai has no stub, types only), and any reader of it — a runtime member of pi-ai — stops explicitly where it runs.
import { registerBunOAuthFlows } from "@earendil-works/pi-ai/bun-oauth";
import { registerLazyBedrockProvider } from "@earendil-works/pi-ai/lazy-bedrock-provider";

registerBunOAuthFlows();
registerLazyBedrockProvider();
console.log("registered");
