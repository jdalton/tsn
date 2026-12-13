// A dispatch through an interface member `list(options?: Opts)` / `refresh(options?: RefreshOpts)` while unrelated classes of the
// program have same-named methods taking another object type (pi's CredentialStore.list vs LlamaClient.list(options = {}), Models.refresh
// vs CacheWarmer's private refresh(run: ActiveRun)): the slot of such a class must not pass the interface's struct to the method raw.
interface Opts {
  signal?: AbortSignal;
}
interface Info {
  id: string;
}
interface Store {
  list(options?: Opts): Promise<readonly Info[]>;
}
interface RefreshOpts {
  allowNetwork?: boolean;
  providers?: readonly string[];
  signal?: AbortSignal;
}
interface Models {
  refresh(options?: RefreshOpts): Promise<{ count: number }>;
}

class MemStore implements Store {
  async list(options?: Opts): Promise<readonly Info[]> {
    return [{ id: options?.signal ? "signal" : "plain" }];
  }
}
class MemModels implements Models {
  async refresh(options: RefreshOpts = {}): Promise<{ count: number }> {
    return { count: options.providers?.length ?? -1 };
  }
}

interface ModelInfo {
  id: string;
  size: number;
}
class Client {
  async list(options: { reload?: boolean; signal?: AbortSignal } = {}): Promise<ModelInfo[]> {
    return [{ id: options.reload ? "reloaded" : "cached", size: 1 }];
  }
}
interface Run {
  isCurrent: () => boolean;
  ttlMs: number;
}
class Warmer {
  runs: Run[] = [];
  start(): void {
    const run: Run = { isCurrent: () => true, ttlMs: 5 };
    this.runs.push(run);
    void this.refresh(run);
  }
  private async refresh(run: Run): Promise<void> {
    console.log("warm", run.isCurrent(), run.ttlMs);
  }
}

async function useStore(s: Store, o?: Opts) {
  const xs = await s.list(o);
  console.log(xs.map((x) => x.id).join(","));
}
async function useModels(m: Models, o?: RefreshOpts) {
  const r = await m.refresh(o);
  console.log(r.count);
}

async function main() {
  const c = new Client();
  console.log((await c.list({ reload: true }))[0].id, (await c.list())[0].id);
  new Warmer().start();
  await useStore(new MemStore());
  await useStore(new MemStore(), { signal: new AbortController().signal });
  await useModels(new MemModels(), { providers: ["a", "b"] });
  await useModels(new MemModels());
  // values of unknown producer (from a dynamic value): every class with the member is a candidate
  const anyStore: unknown = new MemStore();
  await useStore(anyStore as Store, { signal: new AbortController().signal });
  const anyModels: unknown = new MemModels();
  await useModels(anyModels as Models, { allowNetwork: true });
}
main();
