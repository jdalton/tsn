// Reading a key absent from a dictionary where undefined is handled (bugs.md 12-04 "reading a key absent from a dictionary stops
// outright"): compared with undefined, `??`, a condition, string concatenation, `?.`, by subscript and by name, on dictionaries of
// numbers, strings, objects and dynamic values. (These reads are TIR nodes on the dictionary and key, codegen/recreadv.rs.)
const nums: Record<string, number> = { a: 1 };
const strs: Record<string, string> = { s: "x" };
const objs: Record<string, { n: number }> = { o: { n: 3 } };
const dyns: Record<string, unknown> = { d: [1, 2] };
function show(k: string): string {
  const parts: string[] = [];
  parts.push(String(nums[k] === undefined), String(nums[k] ?? -1), nums[k] ? "t" : "f", "n:" + nums[k]);
  parts.push(strs[k] ?? "none", "s:" + strs[k], String(strs[k]?.length));
  parts.push(String(objs[k]?.n), String(objs[k] === undefined));
  parts.push(String(dyns[k] === undefined), JSON.stringify(dyns[k] ?? null));
  return parts.join(" ");
}
for (const k of ["a", "s", "o", "d", "zz"]) console.log(k, show(k));
const byName: Record<string, number> = {};
console.log(byName.missing === undefined, byName.missing ?? 7);
byName.missing = 2;
console.log(byName.missing, byName["missing"] + 1);
