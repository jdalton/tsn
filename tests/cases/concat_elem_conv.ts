// concat arguments whose element representations differ: convert element by element and then concatenate (yaml's json schema: (CollectionTag | ScalarTag)[] joined with ScalarTag[])
interface A { kind: "a"; n: number }
interface B { kind: "b"; s: string }
const bs: B[] = [{ kind: "b", s: "x" }, { kind: "b", s: "y" }];
const one: B = { kind: "b", s: "z" };
const all = ([{ kind: "a", n: 1 }] as Array<A | B>).concat(bs, one);
console.log(all.length, all.map(t => (t.kind === "a" ? "a" + t.n : "b" + t.s)).join(","));
const nums: number[] = [1, 2];
const mixed = ([] as unknown[]).concat(nums, ["q"], 3);
console.log(mixed.length, JSON.stringify(mixed));
const anyArr: unknown = ["r", 4];
const anyOne: unknown = "s";
console.log(JSON.stringify(([0] as unknown[]).concat(anyArr, anyOne, [[5]])));
