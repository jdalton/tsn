// A phantom brand: an interface keyed only by a `declare const brand: unique symbol` (the openai SDK's Provider, internal/provider.ts).
// The brand has no runtime value, so the handle is any object (here `Object.freeze({})`) and a WeakMap recognizes it.
declare const providerBrand: unique symbol;
export interface Provider {
  readonly [providerBrand]: true;
}
interface Definition {
  name: string;
  configure: () => string;
}
const definitions = new WeakMap<Provider, Definition>();
function createProvider(definition: Definition): Provider {
  const provider = Object.freeze({}) as Provider;
  definitions.set(provider, definition);
  return provider;
}
function configureProvider(provider: Provider): string {
  const definition = definitions.get(provider);
  if (!definition) {
    throw new Error("Invalid provider. Providers must be created with createProvider().");
  }
  return definition.name + ":" + definition.configure();
}
const a = createProvider({ name: "a", configure: () => "one" });
const b = createProvider({ name: "b", configure: () => "two" });
console.log(configureProvider(a), configureProvider(b), a === b);
try {
  configureProvider({} as Provider);
} catch (e) {
  console.log((e as Error).message);
}
const opt: { provider?: Provider | undefined } = { provider: b };
console.log(opt.provider ? configureProvider(opt.provider) : "none");
