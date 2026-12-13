// Testing union types: several objects with a discriminant field, string or number fields, nullable objects, output as JSON and then parsed back and handled by the discriminant branch.
type Shape = { kind: "circle"; r: number } | { kind: "rect"; w: number; h: number } | { kind: "label"; text: string; size?: number };

function area(s: Shape): number {
  if (s.kind === "circle") return Math.round(3.14159 * s.r * s.r * 100) / 100;
  if (s.kind === "rect") return s.w * s.h;
  return 0;
}

const shapes: Shape[] = [
  { kind: "circle", r: 1 },
  { kind: "rect", w: 2, h: 3 },
  { kind: "label", text: "hello" },
  { kind: "label", text: "big", size: 20 },
];
for (const s of shapes) console.log(JSON.stringify(s), area(s));
console.log(JSON.stringify(shapes));
console.log(JSON.stringify(shapes, null, 1));

interface Field { name: string; value: string | number | boolean | null }
const fields: Field[] = [
  { name: "a", value: "text" },
  { name: "b", value: 12 },
  { name: "c", value: true },
  { name: "d", value: null },
];
console.log(JSON.stringify(fields));
const fieldsBack = JSON.parse(JSON.stringify(fields)) as Field[];
for (const f of fieldsBack) {
  const v = f.value;
  if (typeof v === "string") console.log(f.name, "string", v.length);
  else if (typeof v === "number") console.log(f.name, "number", v + 1);
  else if (typeof v === "boolean") console.log(f.name, "boolean", !v);
  else console.log(f.name, "null");
}

const parsed: unknown = JSON.parse(JSON.stringify(shapes));
let total = 0;
const kinds: string[] = [];
if (Array.isArray(parsed)) {
  for (const item of parsed) {
    kinds.push(item.kind);
    if (item.kind === "circle") total += item.r;
    else if (item.kind === "rect") total += item.w * item.h;
    else total += (item.size ?? 1) + item.text.length;
  }
}
console.log(kinds.join(","), total);

type Result = { ok: true; value: number } | { ok: false; error: string };
function run(n: number): Result {
  if (n >= 0) return { ok: true, value: Math.sqrt(n) };
  return { ok: false, error: "negative: " + n };
}
console.log(JSON.stringify(run(16)), JSON.stringify(run(-1)), JSON.stringify([run(4), run(-4)]));

interface Node2 { id: number; parent: Node2 | null; alias?: string | null }
const root: Node2 = { id: 1, parent: null };
const child: Node2 = { id: 2, parent: root, alias: null };
const leaf: Node2 = { id: 3, parent: child, alias: "leaf" };
console.log(JSON.stringify(leaf));
const ids: (string | number)[] = [1, "two", 3, "four"];
console.log(JSON.stringify(ids), JSON.stringify({ ids: ids }));
