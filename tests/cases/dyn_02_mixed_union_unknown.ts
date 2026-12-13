// Test dynamic values: a union mixing strings and arrays, narrowing unknown, putting various values into unknown and taking them back out.
interface TextPart { text: string; weight: number }

type Content = string | TextPart[];

function flatten(content: Content): string {
  if (typeof content === "string") return content;
  let out = "";
  for (const part of content) out += part.text + "(" + part.weight + ")";
  return out;
}

function weightOf(content: Content): number {
  if (typeof content === "string") return content.length;
  let total = 0;
  for (const part of content) total += part.weight;
  return total;
}

function describe(value: unknown): string {
  if (value === undefined) return "undefined";
  if (value === null) return "null";
  if (typeof value === "string") return "string:" + value.length;
  if (typeof value === "number") return "number:" + (value * 2);
  if (typeof value === "boolean") return "boolean:" + (value ? "yes" : "no");
  if (Array.isArray(value)) return "array";
  if (typeof value === "function") return "function";
  return "object";
}

const messages: Content[] = [
  "plain text",
  [{ text: "a", weight: 2 }, { text: "bc", weight: 5 }],
  "",
  [],
];
let totalWeight = 0;
for (const m of messages) {
  console.log("content", flatten(m) === "" ? "<empty>" : flatten(m), weightOf(m));
  totalWeight += weightOf(m);
}
console.log("totalWeight", totalWeight);

const things: unknown[] = [];
things.push("hello");
things.push(21);
things.push(true);
things.push(null);
things.push(undefined);
things.push([1, 2, 3]);
things.push({ a: 1 });
things.push((x: number) => x + 1);
let line = "";
for (const t of things) line += describe(t) + " ";
console.log(line);

let truthy = 0;
for (const t of things) if (t) truthy++;
console.log("truthy", truthy, "of", things.length);

function pick(flag: number): string | number {
  return flag % 2 === 0 ? "even" + flag : flag * 10;
}
let acc = "";
let numeric = 0;
for (let i = 0; i < 6; i++) {
  const p = pick(i);
  if (typeof p === "number") numeric += p;
  else acc += p + ";";
}
console.log(acc, numeric);
