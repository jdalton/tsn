// A file reached only through `import type` value-imports a class used as a field type (pi's model-catalog-refresh.ts → model-runtime.ts → RuntimeCredentials).
import type { ModelRuntime, RefreshResult } from "./runtime.ts";
type Catalog = Pick<ModelRuntime, "refresh">;
class Coordinator {
  private readonly active = new WeakMap<Catalog, Promise<RefreshResult>>();
  refresh(rt: Catalog): Promise<RefreshResult> {
    let p = this.active.get(rt);
    if (!p) {
      p = rt.refresh({ signal: new AbortController().signal });
      this.active.set(rt, p);
    }
    return p;
  }
}
const c = new Coordinator();
const fake: Catalog = { refresh: async () => ({ ok: true, count: 41 }) };
c.refresh(fake).then((r) => console.log(r.ok, r.count));
c.refresh(fake).then((r) => console.log(r.ok, r.count));
