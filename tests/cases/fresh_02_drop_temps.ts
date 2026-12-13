// Temporary arrays made by built-ins whose result is fresh (codegen/facts.rs intrinsic table: Object.keys / entries, Array.from)
// are returned once the expression or block that uses them ends (hofs.rs); the values stay the same.
const o: Record<string, number> = { a: 1, b: 2, c: 3 };
console.log(Object.keys(o).length, Object.entries(o).filter(([, v]) => v > 1).length);
console.log(Array.from({ length: 4 }, (_, i) => i * 2).length);
for (let i = 0; i < 3; i++) {
  const ks = Object.keys(o);
  ks.push("x" + i);
  ks.sort();
  console.log(ks.join(","), ks.indexOf("b"), ks.includes("x1"));
}
Object.keys(o).forEach((k) => console.log(k, o[k]));
// a user method that happens to be called `slice` is not the built-in: its result is the receiver, not a fresh array
class Box { items: number[] = [1, 2]; slice(): Box { return this; } }
const b = new Box();
const b2 = b.slice();
b2.items.push(3);
console.log(b.items.length, b === b2);
