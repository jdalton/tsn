// An out-of-bounds array index reads undefined (the type says string), followed by ?.: it must short-circuit on undefined (ufo joinRelativeURL)
const segs: string[] = [];
console.log(segs[segs.length - 1]?.endsWith(":/"));
segs.push("http:/");
console.log(segs[segs.length - 1]?.endsWith(":/"), segs[5]?.length, segs[0]?.toUpperCase());
const nums: number[] = [1];
console.log(nums[3]?.toFixed(2), nums[0]?.toFixed(1));
const objs: { a: number }[] = [];
console.log(objs[0]?.a, objs.at(-1)?.a);
