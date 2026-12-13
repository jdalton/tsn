export {};
// the built-in iterables expose Symbol.iterator; Array.from maps while iterating; continue in a switch runs the finally
const isIt = (x: any) => typeof x === "object" && x !== null && typeof x[Symbol.iterator] === "function";
console.log(isIt([1]), isIt(new Map()), isIt(new Set()), isIt({}), typeof ("ab" as any)[Symbol.iterator]);
console.log([1, 2][Symbol.iterator]().next(), [...("a\u{1F600}b" as any)[Symbol.iterator]()]);
console.log([...new Map([[1, 2]])[Symbol.iterator]()], [...new Set([3])[Symbol.iterator]()], [].values === [][Symbol.iterator]);
function* gen() { for (let i = 0; i < 3; i++) { console.log("gen", i); yield i; } }
console.log(Array.from(gen(), (x) => { console.log("map", x); return x * 10; }));
const out: string[] = [];
for (let n = 1; n <= 3; n++) {
  try {
    switch (n) { case 2: out.push("two"); continue; default: out.push("n" + n); }
    out.push("tail" + n);
  } finally { out.push("f" + n); }
}
console.log(out.join(" "));
