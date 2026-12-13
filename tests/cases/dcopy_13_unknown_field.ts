// docs/bugs.md 427 (w-md's form): an `unknown` field of a typed object read back as number[] and pushed to: the push is seen through the field.
const box: { items: unknown } = { items: [1] };
const view = box.items as number[];
view.push(2);
console.log((box.items as number[]).length, view.length);
const tags: { [k: string]: unknown } = { list: ["a"] };
const ls = tags.list as string[];
ls.push("b");
ls[0] = "z";
console.log(JSON.stringify(tags));
