// expect-error: error[TSN2011]: using Set<数字> as iterator is not supported yet
// convtab cell Set -> Iter (tools/convtab/pairs.py; docs/REPORT-convcases.md): iteration over a Set is not implemented yet
// (iter.rs has arms for arrays and classes with [Symbol.iterator], none for Set). Node runs the program; tsn refuses it
// explicitly rather than compiling a different result.
function sum(it: Iterable<number>): number { let s = 0; for (const x of it) s += x; return s; }
console.log(sum(new Set<number>([4, 5])));
