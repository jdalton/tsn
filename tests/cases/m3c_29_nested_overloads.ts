// A function declared with overload signatures inside another function (pi's faux.ts createFauxCore: getModel()), called directly
// and handed out as a value.
type Model = { id: string };
function makeCore(models: Model[]) {
  function getModel(): Model;
  function getModel(id: string): Model | undefined;
  function getModel(id?: string): Model | undefined {
    if (!id) return models[0];
    return models.find((m) => m.id === id);
  }
  console.log(getModel().id, getModel("b")?.id, getModel("z") === undefined);
  return { models, getModel };
}
const core = makeCore([{ id: "a" }, { id: "b" }]);
console.log(core.getModel().id, core.getModel("a")?.id, core.getModel("q") === undefined);
