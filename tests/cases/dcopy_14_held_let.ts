// docs/REPORT-dcopy.md: `let q: T[] = []` then only `q = <dynamic> as T[]` (held as a dynamic value): writes after the assignment reach the source.
const src: any = { a: [1], b: [7] };
let q: number[] = [];
q.push(0);
console.log(q.length);
q = src.a as number[];
q.push(2);
q[0] = 5;
q = src.b as number[];
q.push(8);
console.log(JSON.stringify(src), q.length);
