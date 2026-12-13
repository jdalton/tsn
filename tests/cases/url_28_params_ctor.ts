// Tests the ways to construct URLSearchParams: a string, an object, an array of [name, value], another URLSearchParams, and nothing.
const fromString = new URLSearchParams("a=1&b=2&a=3");
const fromObject = new URLSearchParams({ a: "1", b: "2", "c d": "e&f" });
const fromPairs = new URLSearchParams([["a", "1"], ["b", "2"], ["a", "3"]]);
const copy = new URLSearchParams(fromString);
const empty = new URLSearchParams();
const emptyString = new URLSearchParams("");

console.log(fromString.toString(), fromString.size);
console.log(fromObject.toString(), fromObject.size);
console.log(fromPairs.toString(), fromPairs.size);
console.log(copy.toString(), copy.size);
console.log("[" + empty.toString() + "]", empty.size, "[" + emptyString.toString() + "]", emptyString.size);

// The copy is independent.
copy.append("extra", "x");
copy.delete("b");
console.log(fromString.toString(), "|", copy.toString());

// Objects and arrays coming from variables.
const defaults: Record<string, string> = { page: "1", per_page: "20" };
const pairs: [string, string][] = [];
for (const name of ["id", "name", "price"]) pairs.push(["fields", name]);
const viaRecord = new URLSearchParams(defaults);
const viaPairs = new URLSearchParams(pairs);
console.log(viaRecord.toString(), viaPairs.toString());

// Each item must have exactly two elements.
const broken: string[][] = [["ok", "1"], ["only-name"]];
try {
  new URLSearchParams(broken);
  console.log("不该到这里");
} catch (e) {
  console.log(e instanceof TypeError, e instanceof TypeError ? e.message : "");
}

// Merge two groups of parameters: later ones override earlier ones.
function merge(base: URLSearchParams, over: Record<string, string>): URLSearchParams {
  const out = new URLSearchParams(base);
  for (const key of Object.keys(over)) out.set(key, over[key]);
  return out;
}
console.log(merge(viaRecord, { page: "3", sort: "price" }).toString());
