// docs/bugs.md (w-zod2): a dynamic value decoded into a struct type must keep its extra keys for JSON.stringify.
function parse(x: unknown): { a: number } { return x as { a: number }; }
const lo: { a: number } = parse(JSON.parse('{"a":1,"z":2}'));
console.log(JSON.stringify(lo), Object.keys(lo).join(","));
