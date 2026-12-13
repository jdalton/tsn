// Testing key order: integer-like keys come first (in increasing numeric order), the rest in insertion order; for duplicate keys, the later value wins.
const parsed: unknown = JSON.parse('{"b":1,"a":2,"10":3,"2":4,"c":5,"1":6,"01":7,"-1":8,"1.5":9,"4294967294":10,"4294967295":11,"0":12,"":13}');
console.log(JSON.stringify(parsed));
console.log(JSON.stringify(parsed, null, 1));

const dup: unknown = JSON.parse('{"x":1,"y":2,"x":3,"z":4,"y":5}');
console.log(JSON.stringify(dup));

const rec: Record<string, number> = JSON.parse('{"zeta":1,"7":2,"alpha":3,"3":4,"10":5}');
console.log(Object.keys(rec).join(","));
rec["5"] = 6;
rec["beta"] = 7;
rec["1"] = 8;
console.log(Object.keys(rec).join(","));
console.log(JSON.stringify(rec));

const built: Record<string, string> = {};
built["second"] = "b";
built["20"] = "t";
built["first"] = "a";
built["3"] = "th";
console.log(JSON.stringify(built));

const nested: unknown = JSON.parse('{"outer":{"9":"n","k":"v","1":"o"},"2":{"b":1,"a":2},"list":[{"z":1,"0":2}]}');
console.log(JSON.stringify(nested));

interface Point { x: number; y: number; label: string }
const p: Point = { x: 1, y: 2, label: "p" };
console.log(JSON.stringify(p));
const fromText: Point = JSON.parse('{"x":5,"y":6,"label":"q"}');
console.log(JSON.stringify(fromText), fromText.x + fromText.y, fromText.label);

const copy: unknown = JSON.parse(JSON.stringify(parsed));
console.log(JSON.stringify(copy) === JSON.stringify(parsed));
