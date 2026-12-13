// Testing encoding and decoding of dictionaries (Record): number values, string values, boolean values, object values, nullable values, empty dictionaries, key order, and outputting after deleting keys.
const prices: Record<string, number> = { apple: 1.5, pear: 2, "dried fig": 10.25 };
console.log(JSON.stringify(prices), JSON.stringify(prices, null, 2));
prices["kiwi"] = 0.5;
delete prices["pear"];
prices["apple"] += 1;
console.log(JSON.stringify(prices), Object.keys(prices).length);

const names: Record<string, string> = JSON.parse('{"1":"one","b":"bee","0":"zero","a":"ay"}');
console.log(Object.keys(names).join(","), names["0"] + names["1"], JSON.stringify(names));

interface Stat { min: number; max: number }
const stats: Record<string, Stat> = JSON.parse('{"cpu":{"min":1,"max":99},"mem":{"min":10,"max":80}}');
stats["disk"] = { min: 0, max: 100 };
stats["cpu"].max = 100;
let spread = 0;
for (const k of Object.keys(stats)) spread += stats[k].max - stats[k].min;
console.log(spread, JSON.stringify(stats));

const maybe: Record<string, number | null> = JSON.parse('{"a":1,"b":null,"c":3}');
let nulls = 0;
for (const k in maybe) if (maybe[k] === null) nulls++;
console.log(nulls, JSON.stringify(maybe));

const lists: Record<string, number[]> = {};
for (const n of [1, 2, 3, 4, 5, 6]) {
  const key = n % 2 === 0 ? "even" : "odd";
  if (lists[key] === undefined) lists[key] = [];
  lists[key].push(n);
}
console.log(JSON.stringify(lists));
const listsBack = JSON.parse(JSON.stringify(lists)) as Record<string, number[]>;
listsBack["odd"].push(7);
console.log(lists["odd"].length, listsBack["odd"].length, listsBack["even"].join("+"));

const empty: Record<string, number> = {};
console.log(JSON.stringify(empty), JSON.stringify(empty, null, 2), JSON.stringify({ e: empty }), JSON.stringify([empty]));
const emptyBack = JSON.parse("{}") as Record<string, number>;
emptyBack["first"] = 1;
console.log(Object.keys(emptyBack).length, JSON.stringify(emptyBack));

const flags: Record<string, boolean> = { a: true, b: false };
const flagsBack: Record<string, boolean> = JSON.parse(JSON.stringify(flags));
console.log(flagsBack["a"], flagsBack["b"], JSON.stringify(flagsBack));

const deep: Record<string, Record<string, string[]>> = JSON.parse('{"x":{"y":["z","w"]},"e":{}}');
deep["x"]["y"].push("v");
deep["e"]["new"] = [];
console.log(JSON.stringify(deep), deep["x"]["y"].length);

function invert(r: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of Object.keys(r)) out[r[k]] = k;
  return out;
}
console.log(JSON.stringify(invert(names)), JSON.stringify(invert(JSON.parse('{"k":"v","10":"7","x":"3"}'))));

const counts: Record<string, number> = {};
for (const w of "the quick brown fox jumps over the lazy dog the end".split(" ")) counts[w] = (counts[w] ?? 0) + 1;
console.log(JSON.stringify(counts));
