import arrow, { Upper, fixed, mk, type Ctx, type Plug } from "./plug.ts";
import * as T from "./table.ts";
import { type Audited, type Size } from "./table.ts";
const ps: Plug[] = [new Upper(), mk("a", 1), fixed, mk("b", 10), arrow];
const ctx: Ctx = { input: "hi", log: [] };
for (let round = 0; round < 2; round++) {
  for (const p of ps) console.log(p.name, p.weight ?? -1, p.apply(ctx), ctx.input);
}
console.log(ctx.log.join(","));
const order: Array<[Size, Size]> = [["s", "l"], ["m", "m"]];
for (const [x, y] of order) console.log(x + y, T.price(x) + T.price(y), T.PRICE[y]);
for (const s of T.Sizes) console.log(s, T.price(s));
const au: Audited = { id: "e1", at: "t0", version: 3, a: "", b: "", by: "me" };
console.log(T.stamp(au), T.tag(au), au.by);
const counts = T.countBy(["x", "yy", "x", "中文", "😀"], (s) => s);
console.log(Object.keys(counts).join(","), counts["x"], T.outer(1).join(","));
let out = "";
for (const ch of "aé中😀b") { if (ch === "é") continue; out += "[" + ch + ":" + ch.length + "]"; }
console.log(out);
