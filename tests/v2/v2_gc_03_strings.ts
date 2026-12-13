export {};
// Strings and objects that outgrow their inline slots (overflow arrays reallocated while the object is old).
let s = "";
for (let i = 0; i < 3000; i++) s = s + (i % 10);
console.log(s.length, s[0], s[2999]);
const wide: Record<string, string> = {};
const parts: string[] = [];
for (let i = 0; i < 70; i++) {
  wide["key" + i] = "value-" + i + "-" + s.length;
  for (let j = 0; j < 30; j++) parts.push("p" + j);
  if (parts.length > 500) parts.length = 0;
}
console.log(wide["key0"], wide["key35"], wide["key69"], parts.length);
const joined = [1, "two", { three: 3 }, null, undefined, 6].join("|");
let words = "";
for (let i = 0; i < 200; i++) words = [words.length, "w" + i, joined.length].join(" ");
console.log(joined, words);
const small = { a: "x" + 1, b: "y" + 2 };
const objs = [];
for (let i = 0; i < 1000; i++) objs.push({ i: i, s: "o" + i, inner: { t: typeof i + i } });
console.log(objs.length, objs[999], small, typeof small.a);
