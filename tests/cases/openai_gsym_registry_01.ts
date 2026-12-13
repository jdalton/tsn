// A cross-copy registry on the global object under a global symbol (openai 7.59.0 internal/provider.ts): the global held in a const
// cast to any, read with a cast to the registry type, created once with Object.defineProperty.
type Provider = { readonly id: string };
type ProviderDefinition = { name: string };

const providerDefinitionsKey = Symbol.for('openai.node.providerDefinitions.v1');
const providerGlobal = globalThis as any;
const existingProviderDefinitions = providerGlobal[providerDefinitionsKey] as WeakMap<Provider, ProviderDefinition> | undefined;
const providerDefinitions = existingProviderDefinitions ?? new WeakMap<Provider, ProviderDefinition>();
if (!existingProviderDefinitions) {
  Object.defineProperty(providerGlobal, providerDefinitionsKey, { value: providerDefinitions });
}

function createProvider(definition: ProviderDefinition): Provider {
  const p: Provider = { id: definition.name + '#' };
  providerDefinitions.set(p, definition);
  return p;
}

const again = providerGlobal[providerDefinitionsKey] as WeakMap<Provider, ProviderDefinition> | undefined;
console.log(existingProviderDefinitions === undefined, again === providerDefinitions);
const p = createProvider({ name: 'local' });
console.log(again?.get(p)?.name, again?.has({ id: 'x' }));
