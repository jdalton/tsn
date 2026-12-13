// hono's c.var: an empty interface and Record<string, any> intersected as the return type, with the value Object.fromEntries(Map<unknown, unknown>)
export interface VarMap {}
type IsAny<T> = boolean extends (T extends never ? true : false) ? true : false;
class Ctx<V = any> {
  #var: Map<unknown, unknown> | undefined;
  set(k: string, v: unknown): void {
    this.#var ??= new Map();
    this.#var.set(k, v);
  }
  get var(): Readonly<VarMap & (IsAny<V> extends true ? Record<string, any> : V)> {
    if (!this.#var) {
      return {} as any;
    }
    return Object.fromEntries(this.#var);
  }
}
const c = new Ctx();
console.log(JSON.stringify(c.var));
c.set("user", "ada");
c.set("n", 3);
c.set("flags", [1, 2]);
const v = c.var;
console.log(JSON.stringify(v), v.user, Object.keys(v).length);
const m = new Map<string, number>([["a", 1], ["b", 2]]);
console.log(JSON.stringify(Object.fromEntries(m)));
// An empty interface and object intersected (hono's Context, after erasure, E['Variables'] is object by the constraint)
function vars(m: Map<unknown, unknown>): Readonly<VarMap & object> {
  return Object.fromEntries(m);
}
const vv = vars(new Map<unknown, unknown>([["k", 1]]));
console.log(JSON.stringify(vv));
const e: VarMap = { anything: 1 };
console.log(JSON.stringify(e));
