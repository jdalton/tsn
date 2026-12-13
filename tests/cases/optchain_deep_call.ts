// ?. deeper in the chain, with the method call at the chain end: a?.b.c.m(...). When a has no value the whole chain is undefined, and the arguments are not evaluated
interface Tag { tag: string; default?: boolean }
interface Ctx { doc: { schema: { tags: Tag[] }; name: string } }
let calls = 0;
const arg = (s: string) => { calls++; return s; };
const has = (ctx: Ctx | undefined) => ctx?.doc.schema.tags.some(tag => tag.tag === arg("m") && tag.default);
const names = (ctx: Ctx | undefined) => ctx?.doc.schema.tags.map(t => t.tag).join(arg("+"));
const up = (ctx: Ctx | undefined) => ctx?.doc.name.toUpperCase();
const first = (ctx?: Ctx) => ctx?.doc.name.slice(1).concat(arg("!"));
const c: Ctx = { doc: { schema: { tags: [{ tag: "x1" }, { tag: "m", default: true }] }, name: "yaml" } };
console.log(has(undefined), has(c), calls);
console.log(names(undefined), names(c), calls);
console.log(up(undefined), up(c), first(), first(c));
