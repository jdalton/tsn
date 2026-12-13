// Test dynamic values: a union type that contains itself like JSON, hand-building a config tree, recursively counting, reading values by path, converting to text.
type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

function kindOf(v: Json): string {
  if (v === null) return "null";
  if (typeof v === "string") return "string";
  if (typeof v === "number") return "number";
  if (typeof v === "boolean") return "boolean";
  if (Array.isArray(v)) return "array";
  return "object";
}

function countLeaves(v: Json): number {
  if (v === null || typeof v === "string" || typeof v === "number" || typeof v === "boolean") return 1;
  let total = 0;
  if (Array.isArray(v)) {
    for (const item of v) total += countLeaves(item);
    return total;
  }
  for (const key in v) total += countLeaves(v[key]);
  return total;
}

function sumNumbers(v: Json): number {
  if (typeof v === "number") return v;
  if (v === null || typeof v === "string" || typeof v === "boolean") return 0;
  let total = 0;
  if (Array.isArray(v)) {
    for (const item of v) total += sumNumbers(item);
    return total;
  }
  for (const key in v) total += sumNumbers(v[key]);
  return total;
}

function render(v: Json): string {
  if (v === null) return "null";
  if (typeof v === "string") return '"' + v + '"';
  if (typeof v === "number") return "" + v;
  if (typeof v === "boolean") return v ? "true" : "false";
  if (Array.isArray(v)) {
    let out = "[";
    for (let i = 0; i < v.length; i++) out += (i > 0 ? "," : "") + render(v[i]);
    return out + "]";
  }
  let out = "{";
  let first = true;
  for (const key in v) {
    out += (first ? "" : ",") + key + ":" + render(v[key]);
    first = false;
  }
  return out + "}";
}

const config: Json = {
  name: "agent",
  retries: 3,
  verbose: false,
  endpoint: null,
  tags: ["fast", "cheap", 7, true],
  limits: { tokens: 4096, cost: 1.5, windows: [15, 60, 1440] },
  nested: { a: { b: { c: "deep" } } },
};

console.log("kind", kindOf(config), kindOf("x"), kindOf(1), kindOf(null), kindOf([1]), kindOf(true));
console.log("leaves", countLeaves(config), "sum", sumNumbers(config));
console.log(render(config));

const list: Json[] = [1, "two", [3, [4, 5]], { six: 6 }, null, false];
let kinds = "";
for (const item of list) kinds += kindOf(item) + " ";
console.log(kinds + "| leaves", countLeaves(list), "sum", sumNumbers(list));
console.log(render(list));
const same: Json = "two";
console.log("eq", list[1] === same, list[0] === 1, list[4] === null, list[5] === true, list[2] === list[2]);
