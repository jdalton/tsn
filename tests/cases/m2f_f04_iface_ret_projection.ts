// pi's cache-stats.ts ModelPriceSource: an interface method whose return type is a narrower structural view
// ({ cost: { cacheRead } } | undefined) of what the implementing classes return (Model | undefined, a wider object).
// gcc rejected the interface dispatch before (returning struct G_… from a function returning struct S_…).
interface Cost {
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
}
interface ModelA {
  id: string;
  provider: string;
  api: "a";
  cost: Cost;
  contextWindow: number;
}
interface ModelB {
  id: string;
  provider: string;
  api: "b";
  cost: Cost;
  reasoning: boolean;
}
type AnyModel = ModelA | ModelB;
interface ModelPriceSource {
  getModel(provider: string, modelId: string): { cost: { cacheRead: number } } | undefined;
}
class ModelsImpl {
  private models: AnyModel[];
  constructor(models: AnyModel[]) {
    this.models = models;
  }
  getModel(provider: string, id: string): AnyModel | undefined {
    return this.models.find((m) => m.provider === provider && m.id === id);
  }
}
class ModelRuntime {
  private impl: ModelsImpl;
  constructor(impl: ModelsImpl) {
    this.impl = impl;
  }
  getModel(providerId: string, modelId: string): AnyModel | undefined {
    return this.impl.getModel(providerId, modelId);
  }
}
function price(src: ModelPriceSource, p: string, id: string): string {
  const m = src.getModel(p, id);
  return m ? `cacheRead=${m.cost.cacheRead}` : "unknown";
}
const cost: Cost = { input: 1, output: 2, cacheRead: 0.25, cacheWrite: 3 };
const impl = new ModelsImpl([
  { id: "a1", provider: "x", api: "a", cost, contextWindow: 10 },
  { id: "b1", provider: "y", api: "b", cost: { ...cost, cacheRead: 0.5 }, reasoning: true },
]);
const rt = new ModelRuntime(impl);
const sources: ModelPriceSource[] = [impl, rt];
for (const s of sources) console.log(price(s, "x", "a1"), price(s, "y", "b1"), price(s, "z", "c"));
