// Object literals written out of declaration order, enumerated (Object.keys / JSON): the key-order side table must give each live
// object its own order, also after many objects died and their memory was reused (GC build: the table holds them weakly)
type R = { a: number; b: string; c: number[] };
function mk(i: number): R {
  return i % 2 === 0 ? { c: [i], b: "x" + i, a: i } : { a: i, b: "y" + i, c: [] };
}
let keep: R[] = [];
let h = 0;
for (let round = 0; round < 200; round++) {
  const tmp: R[] = [];
  for (let i = 0; i < 2000; i++) tmp.push(mk(i + round));
  for (const r of tmp) h = (h * 31 + Object.keys(r).join("").charCodeAt(0)) >>> 0;
  if (round % 50 === 0) keep.push(tmp[round % 7], tmp[(round % 7) + 1]);
}
console.log(h);
for (const r of keep) console.log(Object.keys(r).join(","), JSON.stringify(r));
const fresh: R = { a: 1, b: "z", c: [2] };
console.log(Object.keys(fresh).join(","));
