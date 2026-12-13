// fill, copyWithin, reverse: all mutate in place and return the array itself.
const a = new Uint8Array(8);
console.log(a.fill(7).join(","));
console.log(a.fill(1, 2).join(","));
console.log(a.fill(2, 4, 6).join(","));
console.log(a.fill(3, -2).join(","));
console.log(a.fill(4, -3, -1).join(","));
console.log(a.fill(300, 0, 1).join(","), a.fill(9, 5, 2).join(","), a.fill(5, 100).join(","));
console.log(a.fill(1.9, 0, 2).join(","));
console.log(a.fill(0) === a);

const b = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]);
console.log(b.copyWithin(0, 5).join(","));
console.log(b.copyWithin(2, 0, 3).join(","));
console.log(b.copyWithin(-2, -4).join(","));
console.log(b.copyWithin(1, 0).join(","));
console.log(b.copyWithin(6, 0, 100).join(","), b.copyWithin(0, 4, 2).join(","));

const c = new Uint8Array([1, 2, 3, 4, 5]);
console.log(c.reverse().join(","), c.reverse() === c, new Uint8Array(0).reverse().length, new Uint8Array([9]).reverse().join(","));
const w = new Uint32Array([100000, 200000, 300000]);
console.log(w.reverse().join(","), w.fill(70000, 1).join(","));
const f = new Float64Array(4).fill(0.25);
console.log(f.join(","), f.copyWithin(0, 2).fill(1.5, 3).join(","));
// fill on a sub-view only changes the segment it sees.
const whole = new Uint8Array(6);
whole.subarray(2, 4).fill(9);
console.log(whole.join(","));
