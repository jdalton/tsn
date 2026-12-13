// Calling array methods on any: if at runtime it is an array, call as any[]; the receiver and arguments are evaluated left-to-right first
const a: any = [];
a.push(1);
a.push("x");
console.log(a.length, JSON.stringify(a));
const root: any = Object.create(null);
let t: any = root;
const k: string = "items";
for (let i = 0; i < 2; i++) {
  if (i === 0) t[k] = [];
  t[k].push(t = Object.create(null));
  t.name = "n" + i;
  t = root;
}
console.log(JSON.stringify(root));
console.log(root.items.indexOf(root.items[1]), root.items.map((x: any) => x.name).join("+"));
