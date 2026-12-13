// A built-in tsn does not implement throws an Error with the code ERR_TSN_UNSUPPORTED (Node implements these: the test
// looks only at what both print).
import { closeSync } from "node:fs";
import * as v8 from "node:v8";
import * as util from "node:util";
closeSync(2);   // (tsn says once per built-in on stderr that it is missing)
function probe(name: string, f: () => unknown): void {
  try {
    f();
    console.log(name, "ok");
  } catch (e: any) {
    const ours = e instanceof Error && (e as any).code === "ERR_TSN_UNSUPPORTED" && e.message.startsWith("v2: ");
    console.log(name, ours ? "ok" : e);
  }
}
for (let i = 0; i < 2; i++) probe("serialize", () => v8.serialize({ a: 1 }));
probe("freeze", () => Object.freeze(function f() {}));
probe("inspect", () => util.inspect(new DataView(new ArrayBuffer(4))));
probe("keys", () => ({ ...new Proxy({ a: 1 }, {}) }));
(async () => {
  try {
    v8.deserialize(v8.serialize([1]));
  } catch {
  }
  console.log("after");
})();
