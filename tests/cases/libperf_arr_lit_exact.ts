// Short array literals then grown by push / unshift / splice / end writes (w-libperf tried exact-size allocation for literals of
// <= 8 elements, TSN_ARR_LIT, and dropped it: highlight.js +13%; the case stays as a growth check). 9 elements and spreads too.
const a1 = [1]; a1.push(2, 3); console.log(a1.join(","), a1.length);
const a8 = [1, 2, 3, 4, 5, 6, 7, 8]; a8.push(9); a8.unshift(0); console.log(a8.join(","), a8.length);
const a9 = [1, 2, 3, 4, 5, 6, 7, 8, 9]; a9.push(10); console.log(a9.join(","));
const s = ["x", "y"]; for (let i = 0; i < 20; i++) s.push("z" + i); console.log(s.length, s[21]);
const f = [0.5, 1.5, 2.5]; f.splice(1, 0, 9, 9, 9); console.log(f.join(" "));
const objs = [{ k: 1 }, { k: 2 }]; objs.push({ k: 3 }); console.log(objs.map(o => o.k).join(""));
const nested = [[1], [2, 3], []]; nested[2].push(4); nested.push([5]); console.log(JSON.stringify(nested));
const tail: number[] = [1, 2]; tail[2] = 3; tail[3] = 4; console.log(tail.length, JSON.stringify(tail));
const sp = [...a1, 4]; sp.push(5); console.log(sp.join(","));
const big: number[][] = []; for (let i = 0; i < 1000; i++) big.push([i, i + 1]); let t = 0; for (const p of big) t += p[0] * p[1]; console.log(t);
