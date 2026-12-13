// A string[] stored in an object that is then read through `unknown` (a JSON-schema-like node): read-only array methods on it work like
// in Node (pi-schema's compiler: `Array.isArray(node.required) ? node.required.filter((k) => typeof k === "string") : []`)
function build(names: string[]): Record<string, unknown> {
  const required: string[] = [];
  for (const n of names) if (n !== "skip") required.push(n);
  return { type: "object", ...(required.length > 0 ? { required } : {}) };
}

function compile(node: { readonly [k: string]: unknown }): string {
  const required: string[] = Array.isArray(node.required) ? node.required.filter((k) => typeof k === "string") : [];
  const has = Array.isArray(node.required) && node.required.includes("b");
  const joined = Array.isArray(node.required) ? node.required.map((k) => String(k).toUpperCase()).join("|") : "-";
  return `${required.length} ${required.join(",")} ${has} ${joined}`;
}

console.log(compile(build(["a", "b", "skip", "c"])));
console.log(compile(build(["skip"])));
const s = build(["x"]);
console.log(compile(s), JSON.stringify(s));
// new Set(...) only reads its argument (pi-schema's coerce.ts: `new Set(Array.isArray(schema.required) ? schema.required : [])`)
function requiredSet(schema: { readonly [k: string]: unknown }): Set<unknown> {
  return new Set(Array.isArray(schema.required) ? schema.required : []);
}
const rs = requiredSet(build(["p", "q"]));
console.log(rs.size, rs.has("p"), rs.has("z"), requiredSet(build([])).size);
// a const local that is only iterated (pi-schema's explain.ts: `const required = Array.isArray(node.required) ? node.required : []`)
function missing(node: { readonly [k: string]: unknown }, v: Record<string, unknown>): string[] {
  const required = Array.isArray(node.required) ? node.required : [];
  const out: string[] = [];
  for (const k of required) {
    if (typeof k !== "string") continue;
    if (!Object.hasOwn(v, k)) out.push(k);
  }
  return out.concat([String(required.length)]);
}
console.log(missing(build(["a", "b"]), { a: 1 }).join(","), missing(build([]), {}).join(","));
