// Array.prototype.includes (rt/tsn2_lib.h): an array without holes and no fromIndex compares the same value first, then
// SameValueZero; holes, fromIndex and array-likes take the general path.
const out: string[] = [];
const seps = ["-", "_", "/", "."];
let n = 0;
for (const c of "a-b_c/d.e--f") if (seps.includes(c)) n++;
out.push(`seps ${n}`);
const s1 = "ab", s2 = ["a", "b"].join("");
out.push(`${[s1].includes(s2)} ${["x", s2].includes("ab")} ${["x"].includes("y")}`);
out.push(`${[NaN].includes(NaN)} ${[0].includes(-0)} ${[-0].includes(0)} ${[1, 2, 3].includes(3)} ${[1.5].includes(1.5)} ${["1"].includes(1 as any)}`);
const holes: (number | undefined)[] = [1, , 3];
out.push(`${holes.includes(undefined)} ${holes.includes(3)} ${[, ,].includes(undefined)}`);
out.push(`${[1, 2, 3].includes(1, 1)} ${[1, 2, 3].includes(3, -1)} ${[].includes(undefined as never)}`);
const o = { a: 1 };
out.push(`${[o, {}].includes(o)} ${[{}].includes(o)} ${[null, undefined].includes(null)} ${[true].includes(true)}`);
out.push(`${Array.prototype.includes.call({ length: 2, 0: "a", 1: "b" }, "b")}`);
console.log(out.join("\n"));
