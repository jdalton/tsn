// WS4: spec details the compiler's own C emitters get wrong and the TypeScript built-ins (lib/js/array.ts) get right (docs/bugs.md
// 12-06): map reads the length once (elements pushed by the callback are not visited, removed ones are holes in the result), find
// visits every index below the original length (undefined for removed ones), sort moves undefined elements to the end without
// calling the comparator (the default; TSN_TS_BUILTINS=0 gets them wrong).
const g1 = [1, 2, 3];
console.log(g1.map((x, i, a) => { if (i === 0) a.push(99); return x * 10; }).join(","), g1.length);
const g2 = [1, 2, 3, 4];
const m2 = g2.map((x, i, a) => { if (i === 1) a.pop(); return x; });
console.log(m2.length, m2.join(","), g2.length);
const g5 = [1, 2, 3];
let fseen = "";
g5.find((x, i, a) => { fseen += String(x) + ","; if (i === 0) a.pop(); return false; });
console.log(fseen);
// undefined elements go to the end without comparator calls
const u: (number | undefined)[] = [3, undefined, 1, undefined, 2];
let ucalls = 0;
u.sort((x, y) => { ucalls++; return (x as number) - (y as number); });
console.log(u.join(","), u.length, ucalls);
