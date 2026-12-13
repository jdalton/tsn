// arrays given to forEach / map / filter / reduce with a proven callback (TSN_V2_OPT=stack)
let total = 0;
const SAVED: any[] = [];
function h1(i: number): number { let s = 0; [i, i + 1, i + 2].forEach((x) => { s += x; }); return s; }            // S
function h2(i: number): number { return [i, 2, 3].map((x) => x * 2).reduce((a, b) => a + b, 0); }                 // S (the literal), map's result H
function h3(i: number): number { const a = [i, 5]; a.forEach((x, k, arr) => { if (k === 0 && i % 100 === 0) SAVED.push(arr); }); return a.length; }   // H (callback keeps the array)
function h4(i: number): number { const o = { v: i }; const a = [o, o]; a.forEach((x) => { total += x.v; }); return 1; }   // a S, o H (given to the callback)
for (let i = 0; i < 2000; i++) total += h1(i) + h2(i) + h3(i) + h4(i);
console.log(total, SAVED.length, SAVED[2][0]);
