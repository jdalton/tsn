// 期望运行时报错：TsnUnsupportedError
// 编译环境：TSN_STRICT_UNSUPPORTED=0
// tsn-types: node
// fs.FSWatcher has a representation (lib/node/fs+watch.ts) but fs.watch is not implemented: the call inside the program's own
// try/catch throws TsnUnsupportedError there and the fallback runs (pi's utils/fs-watch.ts and its FSWatcher fields).
import { type FSWatcher, type WatchListener, watch } from "node:fs";

function closeWatcher(watcher: FSWatcher | null | undefined): void {
  if (!watcher) return;
  try {
    watcher.close();
  } catch {
    // ignore
  }
}

function watchWithErrorHandler(path: string, listener: WatchListener<string>, onError: () => void): FSWatcher | null {
  try {
    const watcher = watch(path, listener);
    watcher.on("error", onError);
    return watcher;
  } catch (e) {
    console.log("caught", (e as Error).name);
    onError();
    return null;
  }
}

class Provider {
  private headWatcher: FSWatcher | null = null;
  errors = 0;
  setup(): void {
    this.headWatcher = watchWithErrorHandler(".", () => {}, () => {
      this.errors++;
    });
  }
  dispose(): void {
    closeWatcher(this.headWatcher);
    this.headWatcher = null;
  }
}
const p = new Provider();
p.setup();
p.dispose();
console.log("errors", p.errors);
