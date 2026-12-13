// docs/REPORT-dcopy.md: the view handed on: through an alias and to a function that writes its parameter.
function add(a: number[], v: number) { a.push(v); }
function total(a: number[]): number { let t = 0; for (const x of a) t += x; return t; }
const box: any = { items: [1] };
const xs = box.items as number[];
const ys = xs;
ys.push(2);
add(xs, 3);
add(box.items, 4);
console.log(JSON.stringify(box), total(xs), xs.length);
