// indexOf / lastIndexOf / includes / at / join
const a = new Uint8Array([5, 3, 9, 3, 0, 255, 3]);
console.log(a.indexOf(3), a.indexOf(3, 2), a.indexOf(3, 4), a.indexOf(3, -1), a.indexOf(3, -4), a.indexOf(3, 100), a.indexOf(7));
console.log(a.lastIndexOf(3), a.lastIndexOf(3, 5), a.lastIndexOf(3, 2), a.lastIndexOf(3, -2), a.lastIndexOf(3, 0), a.lastIndexOf(5, -100));
console.log(a.includes(0), a.includes(1), a.includes(255), a.includes(5, 1), a.includes(3, -1));
// Find a value that cannot exist in this kind of array.
console.log(a.indexOf(256), a.indexOf(-1), a.indexOf(3.5), a.includes(NaN), a.indexOf(259));
console.log(a.at(0), a.at(-1), a.at(6), a.at(7), a.at(-7), a.at(-8), a.at(1.9), a.at(NaN));
console.log(a.join(), a.join(""), a.join(" | "), a.join("-").length);
console.log(new Uint8Array(0).join("x") === "", new Uint8Array([7]).join("x"));
// Float arrays: NaN is found by includes but not by indexOf; -0 and 0 count as equal.
const f = new Float64Array([1.5, NaN, -0, 2.25]);
console.log(f.includes(NaN), f.indexOf(NaN), f.indexOf(0), f.includes(-0), f.lastIndexOf(2.25), f.indexOf(1.5));
console.log(f.join(" "));
// 1.1 does not fit in single precision: searching 1.1 finds nothing, searching the actually stored value finds it.
const g = new Float32Array([1.1, 0.5]);
console.log(g.includes(1.1), g.includes(Math.fround(1.1)), g.indexOf(0.5), g.join(","));
const s = new Int16Array([-1, 300, -300]);
console.log(s.indexOf(-1), s.indexOf(65535), s.includes(300), s.at(-1), s.join("/"));
// Find a separator in bytes and split into segments.
function splitAt(data: Uint8Array, sep: number): string[] {
  const out: string[] = [];
  let start = 0;
  while (true) {
    const i = data.indexOf(sep, start);
    if (i < 0) break;
    out.push(data.subarray(start, i).join("."));
    start = i + 1;
  }
  out.push(data.subarray(start).join("."));
  return out;
}
console.log(splitAt(new Uint8Array([1, 2, 0, 3, 0, 0, 4]), 0).join(" ; "));
