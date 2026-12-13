// docs/REPORT-dcopy.md: a let view reassigned from another dynamic value and from a typed array.
const box: any = { a: [1], b: [2] };
let xs: number[] = box.a;
xs.push(10);
xs = box.b;
xs.push(20);
const own: number[] = [3];
xs = own;
xs.push(30);
console.log(JSON.stringify(box), own.join(","), xs.length);
