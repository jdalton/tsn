// Test using fs/promises in a class: the methods are async, store then fetch, and keys are spread across files in the directory.
import * as fsp from "fs/promises";
import * as path from "path";
import * as os from "os";

class Store {
  dir: string;
  hits: number;
  constructor(dir: string) {
    this.dir = dir;
    this.hits = 0;
  }
  fileFor(key: string): string {
    return path.join(this.dir, key + ".txt");
  }
  async put(key: string, value: string): Promise<void> {
    this.hits++;
    await fsp.writeFile(this.fileFor(key), value);
  }
  async get(key: string): Promise<string> {
    this.hits++;
    return fsp.readFile(this.fileFor(key), "utf8");
  }
  async has(key: string): Promise<boolean> {
    try {
      await fsp.stat(this.fileFor(key));
      return true;
    } catch (e1) {
      return false;
    }
  }
  async keys(): Promise<string[]> {
    const names = await fsp.readdir(this.dir);
    const out: string[] = [];
    for (const name of names) {
      if (name.endsWith(".txt")) out.push(name.slice(0, name.length - 4));
    }
    return out.sort();
  }
  async clear(): Promise<void> {
    await fsp.rm(this.dir, { recursive: true, force: true });
    await fsp.mkdir(this.dir, { recursive: true });
  }
}

async function main(): Promise<void> {
  const root = await fsp.mkdtemp(path.join(os.tmpdir(), "tsn-fsp-73-"));
  const store = new Store(path.join(root, "data"));
  await fsp.mkdir(store.dir);
  await store.put("alpha", "1");
  await store.put("beta", "22");
  await store.put("gamma", "333");
  console.log("keys", (await store.keys()).join(","));
  console.log("get alpha", await store.get("alpha"));
  console.log("get gamma", await store.get("gamma"));
  console.log("has delta", await store.has("delta"), "has beta", await store.has("beta"));
  console.log("hits", store.hits);
  // Concurrent write: three keys written together
  const writes: Promise<void>[] = [];
  writes.push(store.put("d1", "x"));
  writes.push(store.put("d2", "y"));
  writes.push(store.put("d3", "z"));
  await Promise.all(writes);
  console.log("keys after", (await store.keys()).join(","));
  console.log("sizes", (await fsp.stat(store.fileFor("d1"))).size, (await fsp.stat(store.fileFor("d3"))).size);
  // After clearing, only the empty directory remains
  await store.clear();
  console.log("cleared", (await store.keys()).length, (await fsp.stat(store.dir)).isDirectory());
  await store.put("again", "back");
  console.log("again", await store.get("again"));
  await fsp.rm(root, { recursive: true, force: true });
  console.log("done");
}

main();
