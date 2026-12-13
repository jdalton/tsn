// Testing narrowing after parsing before use: typeof, Array.isArray, === null, walking the parsed value recursively.
function describe(v: unknown): string {
  if (v === null) return "null";
  if (typeof v === "number") return "number(" + (v + 1) + ")";
  if (typeof v === "string") return "string(" + v.toUpperCase() + ")";
  if (typeof v === "boolean") return v ? "yes" : "no";
  if (Array.isArray(v)) return "array[" + v.length + "]";
  if (typeof v === "object") return "object";
  return "other";
}

function depth(v: unknown): number {
  if (Array.isArray(v)) {
    let d = 0;
    for (const item of v) {
      const k = depth(item);
      if (k > d) d = k;
    }
    return d + 1;
  }
  if (typeof v === "object" && v !== null) {
    const rec = v as Record<string, unknown>;
    let d = 0;
    for (const key of Object.keys(rec)) {
      const k = depth(rec[key]);
      if (k > d) d = k;
    }
    return d + 1;
  }
  return 0;
}

function sumNumbers(v: unknown): number {
  if (typeof v === "number") return v;
  if (Array.isArray(v)) {
    let s = 0;
    for (const item of v) s += sumNumbers(item);
    return s;
  }
  if (typeof v === "object" && v !== null) {
    const rec = v as Record<string, unknown>;
    let s = 0;
    for (const key in rec) s += sumNumbers(rec[key]);
    return s;
  }
  return 0;
}

function collectStrings(v: unknown, out: string[]): void {
  if (typeof v === "string") out.push(v);
  else if (Array.isArray(v)) for (const item of v) collectStrings(item, out);
  else if (typeof v === "object" && v !== null) {
    const rec = v as Record<string, unknown>;
    for (const key of Object.keys(rec)) collectStrings(rec[key], out);
  }
}

const samples: string[] = ["1", '"abc"', "true", "false", "null", "[1,2,3]", '{"a":1}', "[]", "{}"];
for (const s of samples) console.log(s, "->", describe(JSON.parse(s)));

const doc: unknown = JSON.parse('{"name":"doc","size":3,"items":[1,"two",[3,[4,{"five":5,"s":"six"}]],null,true],"meta":{"deep":{"deeper":{"n":10,"t":"ten"}}}}');
console.log("depth", depth(doc), "sum", sumNumbers(doc));
const strings: string[] = [];
collectStrings(doc, strings);
console.log(strings.join("|"));

if (typeof doc === "object" && doc !== null && !Array.isArray(doc)) {
  const rec = doc as Record<string, unknown>;
  const name = rec["name"];
  const size = rec["size"];
  const items = rec["items"];
  if (typeof name === "string" && typeof size === "number" && Array.isArray(items)) {
    console.log(name.length, size * 2, items.length, describe(items[1]), describe(items[2]), describe(items[4]));
  }
  console.log(Object.keys(rec).join(","), "missing" in rec, "name" in rec);
}
