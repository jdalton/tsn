export {};
// worker_threads.markAsUncloneable marks an object (undici's Request / Response / Headers / FormData constructors call it);
// other objects still clone
import { markAsUncloneable } from "node:worker_threads";

class Headers {
  list: string[] = ["a"];
  constructor() {
    markAsUncloneable(this);
  }
}
const h = new Headers();
markAsUncloneable(1 as unknown as object);
markAsUncloneable(null as unknown as object);
markAsUncloneable("s" as unknown as object);
console.log(h.list.length, typeof markAsUncloneable);
console.log(JSON.stringify(structuredClone({ a: [1, 2], b: "x" })));
