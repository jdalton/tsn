// docs/bugs.md (w-md): an array held in a dynamic value read back as number[] and pushed to: the push must be seen through the original.
const box: any = { items: [1] };
const xs = box.items as number[];
xs.push(2);
console.log(box.items.length, xs.length, JSON.stringify(box));
