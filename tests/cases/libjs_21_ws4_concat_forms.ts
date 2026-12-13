// WS4 part 2: concat through lib/js for more forms. An array argument is spread and any other value appended (IsConcatSpreadable);
// the item form is used only when no argument can be an array at run time. Array literals build in the receiver's element type.
const a = [1, 2];
console.log(a.concat(3).join(","), a.concat([3]).join(","), a.concat([]).length, a.concat([4], [5, 6]).join(","), a.concat([7], [8], a).join(","));
const xss: number[][] = [[1], [2]];
console.log(JSON.stringify(xss.concat([[3]])), JSON.stringify(xss.concat([[6]], [[7, 8]])));
const opt: (string | undefined)[] = ["x", undefined];
console.log(JSON.stringify(opt.concat(["w"])), JSON.stringify(opt.concat("v")), opt.concat(undefined).length);
const objs = [{ k: 1 }];
const more: { k: number }[] = [{ k: 2 }];
console.log(JSON.stringify(objs.concat(more)), JSON.stringify(objs.concat(more, objs)));
const strs: string[] = [];
console.log(strs.concat("a").concat("b", "c").join("|"), [0].reduce((acc: number[], x) => acc.concat([x + 1]), []).join(","));
