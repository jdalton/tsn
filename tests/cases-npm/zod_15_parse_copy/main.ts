import { z } from "zod";

// parse() whose result is copied into structs (compiled schemas validate without building zod's output, see zconst.rs
// zod_parse_shared): the result is a new object with zod's output keys only, whatever the input carried.
const Item = z.object({ id: z.number().int(), name: z.string().min(1), tags: z.array(z.string()), note: z.string().optional() });
const Strict = z.strictObject({ a: z.number(), b: z.boolean().nullable() });
const Loose = z.looseObject({ a: z.number() });
const Page = z.object({ items: z.array(Item), next: z.string().nullable() });
const Trimmed = z.object({ s: z.string().trim(), n: z.number().default(7) });

type ItemT = { id: number; name: string; tags: string[]; note?: string };

const raw: unknown = JSON.parse('{"id":1,"name":"a","tags":["x","y"],"extra":true}');
const it: ItemT = Item.parse(raw);
console.log(JSON.stringify(it), it.tags.length, it.note === undefined);
it.tags.push("z");
it.name = "changed";
console.log(JSON.stringify(raw));

const noExtra: unknown = JSON.parse('{"name":"b","id":2,"tags":[],"note":"n"}');
const it2: ItemT = Item.parse(noExtra);
console.log(JSON.stringify(it2));
it2.tags.push("q");
console.log(JSON.stringify(noExtra));

const st: { a: number; b: boolean | null } = Strict.parse(JSON.parse('{"a":1,"b":null}'));
console.log(JSON.stringify(st));
try {
  Strict.parse(JSON.parse('{"a":1,"b":true,"c":3}'));
} catch (e) {
  console.log("strict", (e as Error).message.replace(/\s+/g, " "));
}
const lo = Loose.parse(JSON.parse('{"a":1,"z":2}'));
console.log(JSON.stringify(lo));

const pg: { items: ItemT[]; next: string | null } = Page.parse(JSON.parse('{"items":[{"id":1,"name":"a","tags":[]},{"id":2,"name":"b","tags":["t"],"more":1}],"next":null,"x":0}'));
console.log(JSON.stringify(pg), pg.items.length);
const tr: { s: string; n: number } = Trimmed.parse(JSON.parse('{"s":"  hi  "}'));
console.log(JSON.stringify(tr));
try {
  Item.parse(JSON.parse('{"id":1.5,"name":"","tags":[1]}'));
} catch (e) {
  console.log("invalid", (e as Error).message.replace(/\s+/g, " "));
}
// key order: zod's output follows the shape, then extra keys (loose)
const L2 = z.looseObject({ a: z.number(), b: z.number() });
console.log(JSON.stringify(L2.parse(JSON.parse('{"x":0,"b":2,"a":1,"y":3}'))));
const o3: { a: number; b: number } = z.object({ a: z.number(), b: z.number() }).parse(JSON.parse('{"b":2,"a":1}'));
console.log(JSON.stringify(o3));
