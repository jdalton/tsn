const a: any = [1, [2, [3, [4]]], "x"];
console.log(JSON.stringify(a.flat()), JSON.stringify(a.flat(Infinity)), JSON.stringify(a.flat(2)));
const t: { [k: string]: any } = { kids: [[{ n: 1 }], [{ n: 2 }, [{ n: 3 }]]] };
const ks = t["kids"].flat(Infinity) as { n: number }[];
console.log(ks.length, JSON.stringify(ks));
