// An overloaded function used as a value whose overload parameter has another representation than the implementation's (pi-ai's
// `withClientIdentity(models: MutableModels, …)` / `(models: Models, …)` handed to a higher-order helper): the function-value shell
// passed the overload's representation to the implementation unconverted (gcc: incompatible type for argument 1).
interface Models { name: string; list: string[] }
type MutableModels = Models & { [k: string]: unknown };
function tag(models: MutableModels, who: string): MutableModels;
function tag(models: Models, who: string): Models;
function tag(models: Models, who: string): Models {
  return { name: `${models.name}@${who}`, list: [...models.list, who] };
}
function apply<T>(f: (m: T, w: string) => T, m: T): T { return f(m, "x"); }
const m: Models = { name: "base", list: ["a"] };
const r = apply(tag, m);
console.log(r.name, r.list.join(","));
const g: (m: MutableModels, w: string) => MutableModels = tag;
console.log(g({ name: "mut", list: [] }, "y").name);
