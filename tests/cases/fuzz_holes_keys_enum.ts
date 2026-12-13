// Fuzz-fix leftover: arr.length = n growth leaves holes. Object.keys / for-in / Object.entries skip them, JSON.stringify turns them into null.
const a: number[] = [10, 20].slice(0);
a.length = 4;
console.log(JSON.stringify(Object.keys(a)), JSON.stringify(a));
let s = "";
for (const k in a) s += k + ",";
console.log(s);
console.log(JSON.stringify(Object.entries(a)));
const b: (string | undefined)[] = ["x"];
b.length = 3;
console.log(JSON.stringify(Object.keys(b)), JSON.stringify(Object.entries(b)), JSON.stringify(b));
b[1] = "y";
console.log(JSON.stringify(Object.keys(b)), JSON.stringify(Object.entries(b)), JSON.stringify(b));
const c: number[] = [1, 2];
c.length = 3;
console.log(JSON.stringify(Object.values(c)), Object.values(c).join("|"));
