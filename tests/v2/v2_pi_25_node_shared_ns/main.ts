// namespace objects, import() and the exports of built-in modules used from several modules: the same object everywhere, and what
// a module's evaluation throws is reported the same way
import * as a from "./a.ts";
import * as b from "./b.ts";
import * as path from "node:path";
import { self, other, pathNs, load, loadBad } from "./use.ts";

const keys = (o: object) => Object.keys(o).join(",");
console.log(keys(a), keys(b));
console.log(other() === b, self() !== (a as object), pathNs() === path, a.seen);
console.log((b as any).early);
const x = await import("node:path");
const y = await load("path");
const z = await load("node:" + "path");
console.log(x === path, y === path, z === path, (x as any).default === (path as any).default);
console.log((await import("./late.ts")) === (await load("late")), (await import("./late.ts")).n);
for (const f of [() => import("./bad.ts"), loadBad, () => import("./bad.ts")]) {
  try {
    await f();
    console.log("no error");
  } catch (e) {
    console.log((e as Error).message);
  }
}
