// FAILS on v2: run: an array element past a hole of more than 134 million elements (V8 keeps a sparse array as a dictionary; v2's arrays are dense). cytoscape's propCache[hash].
const a: number[] = [];
a[3405691582] = 1; a[7] = 2;
console.log(a.length, a[3405691582], a[7], Object.keys(a).join());
