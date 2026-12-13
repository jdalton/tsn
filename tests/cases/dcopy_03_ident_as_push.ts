// docs/REPORT-dcopy.md: `const xs = raw as number[]` (raw any, observed afterwards) is a view: writes reach raw.
function make(): any { return JSON.parse("[1, 2]"); }
const raw = make();
const xs = raw as number[];
xs.push(3);
xs[0] = 9;
console.log(JSON.stringify(raw), xs.length, xs[0] + xs[1], raw === xs);
