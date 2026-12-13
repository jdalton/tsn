// docs/REPORT-dcopy.md: mutating array methods on a view, and identity with the original.
const box: any = { items: [5, 1, 4, 2] };
const xs = box.items as number[];
xs.sort((a, b) => a - b);
xs.reverse();
xs.splice(1, 1);
xs.unshift(0);
const last = xs.pop();
xs[0] = 7;
console.log(JSON.stringify(box.items), last, xs === box.items, Array.isArray(xs), xs.indexOf(4), xs.includes(2));
