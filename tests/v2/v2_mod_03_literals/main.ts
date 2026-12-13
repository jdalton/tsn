import { MODELS, LIST, SAME, CTX, LEN, fn, holder, pt, nums, grow } from "./data.ts";
import { reg, before } from "./ns.ts";
export {};
console.log(JSON.stringify(MODELS), SAME, CTX, LEN);
console.log(LIST, Object.is(LIST[7], -0));
console.log(Object.keys(MODELS), Object.keys(MODELS.alpha), holder.fn === fn, holder.arr === LIST, fn());
// mutate static objects: new keys (class transitions), deletes (dictionary mode), array growth
(MODELS as any).gamma = { name: "Gamma" };
delete (MODELS.alpha as any).tags;
MODELS.beta.tags.push("x" as never);
(MODELS.empty as any).a = 1; (MODELS.empty as any).b = 2; (MODELS.empty as any).c = 3; (MODELS.empty as any).d = 4; (MODELS.empty as any).e = 5;
for (let i = 0; i < 40; i++) (MODELS.alpha as any)["k" + i] = [i];
let junk: object[] = [];
for (let i = 0; i < 3000; i++) junk.push({ i, s: "x" + i });
console.log(Object.keys(MODELS), MODELS.beta.tags, MODELS.empty, (MODELS.alpha as any).k39, junk.length);
console.log(Object.getPrototypeOf(MODELS) === Object.prototype, MODELS.hasOwnProperty("alpha"), "name" in MODELS.alpha);
const copy = { ...MODELS.alpha.cost };
console.log(copy, Object.entries(MODELS.beta.cost), JSON.stringify(holder.arr));
Object.freeze(MODELS.beta.cost);
try { (MODELS.beta.cost as any).input = 9; } catch (e) { console.log((e as Error).constructor.name); }
console.log(MODELS.beta.cost.input);
console.log(reg, before);
console.log(grow(), pt, nums, nums[1] * 2);
