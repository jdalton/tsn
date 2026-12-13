// Testing deep nesting: arrays and objects hundreds of levels deep, parsed, counted for depth, and output again, identical to the original.
function nestedArrays(depth: number): string {
  let s = "";
  for (let i = 0; i < depth; i++) s += "[";
  s += "1";
  for (let i = 0; i < depth; i++) s += "]";
  return s;
}

function nestedObjects(depth: number): string {
  let s = "";
  for (let i = 0; i < depth; i++) s += '{"k":';
  s += '"leaf"';
  for (let i = 0; i < depth; i++) s += "}";
  return s;
}

function arrayDepth(v: unknown): number {
  let d = 0;
  let cur: unknown = v;
  while (Array.isArray(cur)) {
    d++;
    cur = cur[0];
  }
  return d;
}

function objectDepth(v: unknown): number {
  let d = 0;
  let cur: unknown = v;
  while (typeof cur === "object" && cur !== null) {
    d++;
    cur = (cur as Record<string, unknown>)["k"];
  }
  return d;
}

for (const depth of [1, 2, 10, 100, 500]) {
  const a = nestedArrays(depth);
  const pa: unknown = JSON.parse(a);
  const o = nestedObjects(depth);
  const po: unknown = JSON.parse(o);
  console.log(depth, arrayDepth(pa), JSON.stringify(pa) === a, objectDepth(po), JSON.stringify(po) === o, JSON.stringify(pa).length, JSON.stringify(po).length);
}

const small: unknown = JSON.parse(nestedObjects(3));
console.log(JSON.stringify(small, null, 2));
console.log(JSON.stringify(JSON.parse(nestedArrays(4)), null, 1));

interface Chain { value: number; next: Chain | null }
let chain: Chain | null = null;
for (let i = 0; i < 300; i++) chain = { value: i, next: chain };
const chainText = JSON.stringify(chain);
console.log(chainText.length, chainText.slice(0, 60));
const chainBack = JSON.parse(chainText) as Chain | null;
let count = 0;
let total = 0;
for (let c = chainBack; c !== null; c = c.next) {
  count++;
  total += c.value;
}
console.log(count, total, JSON.stringify(chainBack) === chainText);

const mixed = '{"a":[{"b":[{"c":[{"d":[1,2,{"e":"deep"}]}]}]}]}';
const pm: unknown = JSON.parse(mixed);
console.log(JSON.stringify(pm) === mixed, JSON.stringify(pm, null, " ").length);
