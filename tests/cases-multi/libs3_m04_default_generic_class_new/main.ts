import Box from './lib.ts';
const a = new Box<string>();
a.add("x").add("y");
const b = new Box();
b.add(3);
console.log(a.size, a.items.join(","), b.size, b.items[0] + 1);
