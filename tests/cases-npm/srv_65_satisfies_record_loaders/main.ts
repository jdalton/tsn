// A table of lazy loaders over a package without a stub, `as const satisfies Record<Id, () => Promise<Runtime>>` with a finite key
// a method-bearing type without a symbol whose members are all declared by the package.
import type { Runtime } from "fake-runtimes";

type RuntimeId = "bar" | "baz";

const LOADERS = {
  bar: async () => (await import("fake-runtimes/runtimes/bar")).createBarRuntime({ mode: "fast" }),
  baz: async () => (await import("fake-runtimes/runtimes/bar")).createBarRuntime({ mode: "slow" }),
} as const satisfies Record<RuntimeId, () => Promise<Runtime>>;

const loading = new Map<RuntimeId, Promise<Runtime>>();

function loadRuntime(id: RuntimeId): Promise<Runtime> {
  let runtime = loading.get(id);
  if (!runtime) {
    runtime = LOADERS[id]();
    loading.set(id, runtime);
  }
  return runtime;
}

console.log("loaders", (Object.keys(LOADERS) as RuntimeId[]).join(","));
if (process.argv.includes("--load")) loadRuntime("bar").then((rt) => console.log(rt.id, rt.start("x")));
