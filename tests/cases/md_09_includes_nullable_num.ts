// indexOf / includes / lastIndexOf on Array<number | null> (micromark's `attentionMarkers.includes(code)`, Code = number | null):
// null finds only null, a number never finds null, NaN is found by includes only.
type Code = number | null;
const markers: Array<Code> = [42, null, 95, NaN];
const probes: Code[] = [42, 95, null, 7, NaN, -0];
for (const c of probes) console.log(c, markers.includes(c), markers.indexOf(c), markers.lastIndexOf(c));
const plain: Array<Code> = [1, 2, 3];
console.log(plain.includes(null), plain.includes(2), plain.indexOf(3, 1), plain.includes(1, 1));
