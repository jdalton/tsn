// Testing JSON.stringify's indentation argument: numbers (0, 1, 2, 10, above 10, fractions, negative), strings (tab, arbitrary text, longer than 10 characters, empty string).
interface Leaf { id: number; tags: string[] }
interface Tree { name: string; leaf: Leaf; leaves: Leaf[]; empty: number[]; none: Record<string, number> }
const tree: Tree = { name: "root", leaf: { id: 1, tags: ["a", "b"] }, leaves: [{ id: 2, tags: [] }, { id: 3, tags: ["c"] }], empty: [], none: {} };

console.log(JSON.stringify(tree));
console.log(JSON.stringify(tree, null));
console.log(JSON.stringify(tree, null, 0));
console.log(JSON.stringify(tree, null, 1));
console.log(JSON.stringify(tree, null, 2));
console.log(JSON.stringify(tree, null, 4));
console.log(JSON.stringify(tree.leaf, null, 10));
console.log(JSON.stringify(tree.leaf, null, 11));
console.log(JSON.stringify(tree.leaf, null, 100));
console.log(JSON.stringify(tree.leaf, null, 2.9));
console.log(JSON.stringify(tree.leaf, null, 0.5));
console.log(JSON.stringify(tree.leaf, null, -3));
console.log(JSON.stringify(tree.leaf, null, NaN));
console.log(JSON.stringify(tree.leaf, null, "\t"));
console.log(JSON.stringify(tree.leaf, null, "--"));
console.log(JSON.stringify(tree.leaf, null, ""));
console.log(JSON.stringify(tree.leaf, null, "0123456789abcdef"));
console.log(JSON.stringify(tree.leaf, undefined, 3));

const width = 3;
const pad = "> ";
console.log(JSON.stringify([1, [2, [3]]], null, width));
console.log(JSON.stringify([1, [2, [3]]], null, pad));

console.log(JSON.stringify([], null, 2), JSON.stringify({}, null, 2), JSON.stringify([[]], null, 2), JSON.stringify([{}], null, 2));
console.log(JSON.stringify(5, null, 2), JSON.stringify("s", null, 2), JSON.stringify(null, null, 2));

const dyn: unknown = JSON.parse('{"a":[1,{"b":[]},[]],"c":{},"d":{"e":{"f":null}}}');
console.log(JSON.stringify(dyn, null, 2));
console.log(JSON.stringify(dyn, null, "\t"));
