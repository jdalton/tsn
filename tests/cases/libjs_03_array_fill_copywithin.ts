// Testing array fill and copyWithin: number and string elements, plus boundaries like negatives, out-of-range, NaN, fractions, and empty arrays.
const a: number[] = [1, 2, 3, 4, 5];
console.log(a.fill(0).join(","), a.length);
const b: number[] = [1, 2, 3, 4, 5];
console.log(b.fill(7, 1).join(","), b.fill(8, 1, 3).join(","));
const c: number[] = [1, 2, 3, 4, 5];
console.log(c.fill(0, -2).join(","), c.fill(0, 0, -3).join(","));
const d: number[] = [1, 2, 3, 4, 5];
console.log(d.fill(0, NaN).join(","), d.fill(0, 1.7, 3.9).join(","), d.fill(0, 100).join(","));
const e: number[] = [1, 2, 3, 4, 5];
console.log(e.fill(0, 3, 1).join(","), e.fill(0, -100, 100).join(","));
const f: number[] = [];
console.log(f.fill(1).length, f.fill(1, 0, 5).length);
const g: number[] = [1, 2, 3];
console.log(g.fill(-0)[0], g.fill(NaN)[1], g.fill(2.5)[2]);

const words: string[] = ["a", "b", "c", "d"];
console.log(words.fill("x", 1, 3).join("|"), words.fill("").join("|"));
const tags: string[] = ["p", "q"];
console.log(tags.fill("z", -1).join(","), tags.fill("w", -5, -1).join(","));

const m: number[] = [1, 2, 3, 4, 5];
console.log(m.copyWithin(0, 2).join(","), m.copyWithin(1, 0, 3).join(","));
const n: number[] = [1, 2, 3, 4, 5];
console.log(n.copyWithin(1, 0).join(","), n.copyWithin(0, 1, 3).join(","));
const o: number[] = [1, 2, 3, 4, 5];
console.log(o.copyWithin(-2, 0).join(","), o.copyWithin(0, -2).join(","));
const p: number[] = [1, 2, 3, 4, 5];
console.log(p.copyWithin(10, 0).join(","), p.copyWithin(0, 10).join(","), p.copyWithin(0, 0, 0).join(","));
const q: number[] = [1, 2, 3];
console.log(q.copyWithin(NaN, NaN, NaN).join(","), q.copyWithin(1.9, 0.5, 2.5).join(","));
const r: number[] = [];
console.log(r.copyWithin(0, 1).length);

const s: string[] = ["a", "b", "c", "d"];
console.log(s.copyWithin(2, 0, 2).join(""), s.copyWithin(0, -1).join("-"));
const t: string[] = ["k", "l"];
console.log(t.copyWithin(1, 0, 1).join(","), t.copyWithin(-1, 0).join(","));
