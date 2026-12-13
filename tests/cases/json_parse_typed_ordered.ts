// JSON.parse(text) as T where the decoded objects are later output with JSON.stringify: the typed fast path fills them only
// when the text's keys are the declared ones in the declared order; any other key sequence (reordered, extra, duplicated keys)
// must give exactly Node's output too (the slow path keeps the source's keys and order).
interface Meta { score: number; group: string; note?: string }
interface Item { id: number; name: string; tags: string[]; active: boolean; meta: Meta }

function roundtrip(label: string, text: string): void {
  const items = JSON.parse(text) as Item[];
  let s = 0;
  for (const it of items) s += it.id + it.meta.score + it.tags.length;
  console.log(label, items.length, s, JSON.stringify(items));
}

roundtrip("in order", '[{"id":1,"name":"a","tags":["x"],"active":true,"meta":{"score":5,"group":"g"}},{"id":2,"name":"b","tags":[],"active":false,"meta":{"score":6,"group":"h"}}]');
roundtrip("optional present", '[{"id":1,"name":"a","tags":["x","y"],"active":true,"meta":{"score":5,"group":"g","note":"n"}}]');
roundtrip("reordered", '[{"name":"a","id":1,"tags":["x"],"active":true,"meta":{"group":"g","score":5}}]');
roundtrip("extra key", '[{"id":1,"name":"a","extra":[1,2,{"q":null}],"tags":["x"],"active":true,"meta":{"score":5,"group":"g","more":true}}]');
roundtrip("duplicate key", '[{"id":1,"name":"a","tags":["x"],"active":true,"name":"z","meta":{"score":5,"group":"g"}}]');
roundtrip("whitespace", ' [ { "id" : 1 , "name" : "a" , "tags" : [ "x" ] , "active" : true , "meta" : { "score" : 5 , "group" : "g" } } ] ');
roundtrip("mixed", '[{"id":1,"name":"a","tags":[],"active":true,"meta":{"score":1,"group":"g"}},{"active":true,"id":2,"name":"b","tags":[],"meta":{"score":2,"group":"g"}},{"id":3,"name":"c","tags":[],"active":true,"meta":{"group":"g","score":3}}]');

// a typed object changed after decoding, then output
const one = JSON.parse('{"id":7,"name":"n","tags":["t"],"active":false,"meta":{"score":1,"group":"g"}}') as Item;
one.meta.score = 99;
one.tags.push("u");
console.log(JSON.stringify(one));
const two = JSON.parse('{"meta":{"score":1,"group":"g"},"id":7,"name":"n","tags":["t"],"active":false}') as Item;
two.id = 8;
console.log(JSON.stringify(two));
