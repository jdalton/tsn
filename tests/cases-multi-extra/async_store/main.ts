// Multiple files + async: import async functions, async generators, and a generic class with async methods from other modules.
import { Cache, fetchItem, pause, walk } from "./store.ts";
import type { Item } from "./store.ts";

const cache = new Cache<Item>();
let total = 0;

async function main(): Promise<void> {
  const a = await cache.load(1, fetchItem);
  const b = await cache.load(2, fetchItem);
  const again = await cache.load(1, fetchItem);
  console.log(a.name, b.name, again.name, cache.hits);
  for await (const item of walk([3, 4, 5])) {
    total += item.id;
  }
  console.log("total", total);
  try {
    await fetchItem(-1);
  } catch (e) {
    console.log(e instanceof RangeError, e instanceof Error ? e.name + ": " + e.message : "?");
  }
  const names = await Promise.all([7, 8].map((id) => fetchItem(id).then((it) => it.name)));
  console.log(names.join(","));
  await pause(2);
  console.log("end");
}

main();
console.log("sync end");
