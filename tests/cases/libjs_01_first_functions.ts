// Testing built-in methods written in TypeScript: Object.fromEntries, the array's at and reduceRight, each used on two element types.
const pairs: [string, number][] = [["a", 1], ["b", 2], ["a", 3]];
const counts = Object.fromEntries(pairs);
console.log(counts["a"], counts["b"], Object.keys(counts).join(","));

const labels: [string, string][] = [];
for (let i = 0; i < 4; i++) labels.push(["k" + i, "v" + (i * i)]);
const table = Object.fromEntries(labels);
console.log(table["k3"], Object.keys(table).length);

const nums = [5, 12, 7, 12, 3];
console.log(nums.at(0), nums.at(-1), nums.at(-5), nums.at(5) === undefined, nums.at(-6) === undefined, nums.at(1.9), nums.at(-0.5));
const words = ["pear", "fig", "plum", "kiwi"];
console.log(words.at(-2), words.at(3), words.at(4) ?? "none");
console.log(nums.reduceRight((acc, n) => acc * 2 + n, 0), words.reduceRight((acc, w) => acc + w[0], ">"));
console.log(nums.reduceRight((acc, n) => acc + (n > 6 ? 1 : 0), 0), words.reduceRight((acc, w) => acc + w.length, 0));
