// docs/REPORT-dcopy.md: decoding a fresh value (ownership transfer) copies; a parsed value observed afterwards is a view.
const s = "[1, 2, 3]";
const a = JSON.parse(s) as number[];
a.push(4);
const raw1: any = JSON.parse(s);
const b = raw1 as number[];
b.push(5);
const raw2: any = JSON.parse(s);
const c = raw2 as number[];
c.push(6);
c.sort((x, y) => y - x);
console.log(a.join(","), b.join(","), c.join(","), JSON.stringify(raw2));
