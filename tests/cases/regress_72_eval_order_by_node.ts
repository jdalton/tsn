// Operands that are evaluated side by side are requested per node from built-in methods / indexing / in / delete / the left-hand side of an assignment (codegen/ops.rs):
// A read-only operand stays in place when only read-only operands follow; when a side-effecting one follows, it is stored first; the order matches Node.
const log: string[] = [];
class Box {
  items: number[] = [1, 2, 3];
  name = "box";
  dict: Record<string, number> = { a: 1, b: 2 };
}
let cur = new Box();
function swap(tag: string): number {
  log.push(tag);
  cur = new Box();
  cur.items = [10, 20, 30];
  cur.name = "new-" + tag;
  cur.dict = { z: 26 };
  return 1;
}
function key(k: string): string {
  log.push("key:" + k);
  return k;
}

// The receiver is a read-only field and the argument has side effects: the receiver must be read first.
const before = cur;
cur.items.push(swap("push"));
console.log(before.items.join(","), cur.items.join(","));

// Indexing access: the object is read first; the index's side effect replaces cur.
cur = new Box();
const got = cur.items[swap("index")];
console.log(got);

// String methods: the receiver is read-only, and of the two arguments the latter has side effects.
cur = new Box();
console.log(cur.name.padEnd(cur.name.length + 2, String(swap("pad"))));

// in: the left side has side effects, the right side is read-only (the right side is read later).
cur = new Box();
console.log(key("z") in cur.dict, (swap("in"), "z") in cur.dict);

// delete: the object is read first, the key has side effects.
cur = new Box();
const d0 = cur.dict;
delete cur.dict[(swap("del"), "a")];
console.log(Object.keys(d0).join(","), Object.keys(cur.dict).join(","));

// The left-hand side of an assignment: the object is settled first, the right-hand side replaces cur.
cur = new Box();
const b0 = cur;
cur.dict[key("k")] = swap("assign");
console.log(JSON.stringify(b0.dict), JSON.stringify(cur.dict));

// Two read-only operands side by side with no side effects after them: no ordering needed.
cur = new Box();
console.log(cur.items.indexOf(cur.items[1]), cur.name.indexOf(cur.name[1]));

// console.log's arguments: printed one by one, the arguments' order unchanged.
cur = new Box();
console.log(cur.name, swap("log"), cur.name);
console.log(log.join(" "));
