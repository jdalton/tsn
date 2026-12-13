// docs/REPORT-dcopy.md: a decoded copy that is never written stays a copy (fast path); the output is the same.
const box: any = JSON.parse('{"items": [3, 1, 2], "names": {"a": "x", "b": "y"}}');
const xs = box.items as number[];
let sum = 0;
for (const x of xs) sum += x;
const names: Record<string, string> = box.names;
console.log(sum, xs.length, xs.map((x) => x * 2).join(","), xs.slice().sort().join(","), JSON.stringify(xs), names.a + names["b"], Object.keys(names).length);
console.log(JSON.stringify(box));
