// `const own = {}.hasOwnProperty; own.call(o, k)` (micromark-util-combine-extensions, decode-named-character-reference):
// same as Object.prototype.hasOwnProperty.call(o, k).
const own = {}.hasOwnProperty;
const table: Record<string, number> = { amp: 38, lt: 60 };
function lookup(name: string): number | false {
  return own.call(table, name) ? table[name] : false;
}
console.log(lookup("amp"), lookup("lt"), lookup("toString"), lookup("nope"));
const rec: Record<number, string[]> = {};
for (const code of [42, 95, 42]) {
  if (!own.call(rec, code)) rec[code] = [];
  rec[code].push("x" + code);
}
console.log(JSON.stringify(rec));
