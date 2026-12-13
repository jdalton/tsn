import { total, add, makeAdder, items, first, second, cfg } from "./barrel.ts";
import { Animal as Creature, Dog, describe, type Named, type Speaker, firstOf, area, type ShapeU } from "./barrel.ts";
import Cat, { sound as catSound } from "./barrel.ts";
import { type OnlyType } from "./types.ts";
import type { Unused } from "./typeonly.ts";
import { Thing } from "./barrel.ts";
interface Named2 { name: string }
class Dog2 implements Speaker { speak(): string { return "dog2"; } }
class Animal { name = "local-animal"; }
const add5 = makeAdder(5);
console.log(total, add(3), total, add5(1), total);
const fns = [1, 2, 3].map((n) => () => add(n));
for (const f of fns) console.log(f(), total);
items.push("z");
console.log(items.join(""), first, second, cfg.depth, cfg.label);
const d = new Dog("rex"); const c = new Cat("tom"); const cr: Creature = d;
const sp: Speaker[] = [d, c, new Dog2()];
console.log(sp.map((s) => s.speak()).join("|"), cr.name, describe(d), describe(c), new Animal().name, catSound);
const nm: Named = { name: "plain" }; const n2: Named2 = nm;
console.log(n2.name, firstOf([1, 2]), firstOf(["a"]), firstOf<boolean>([]));
const shapes: ShapeU[] = [{ kind: "circle", r: 1 }, { kind: "rect", w: 2, h: 3 }];
console.log(shapes.map(area).join(","));
const o: OnlyType = { v: 1 }; const u: Unused | null = null;
console.log(o.v, u === null, new Thing().id, new Thing().id);
try { describe(new Creature("bad")); } catch (e) { console.log(e instanceof Error ? e.message : "?"); }
