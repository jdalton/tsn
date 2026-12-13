// Open struct decoded from JSON: the undeclared keys of the source stay with the object (read by name, written back out in the
// source's key order), writes go to the decoded object.
interface Item { name: string; qty: number; [k: string]: unknown }
const items = JSON.parse('[{"name":"a","qty":1,"color":"red"},{"qty":2,"name":"b"},{"name":"c","qty":3,"size":{"w":1},"n":null}]') as Item[];
for (const it of items) {
  it.qty += 1;
  console.log(it.name, it.qty, JSON.stringify(it["color"]), JSON.stringify(it), String(it.size === undefined));
}
items[1].color = "blue";
console.log(JSON.stringify(items));
