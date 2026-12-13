export {};
type P = { x: number; y: number; name: string };
function mk(x: number, y: number): P {
  return { x, y, name: "p" + x };
}
let sum = 0;
for (let i = 0; i < 1000; i++) {
  const p = mk(i, i * 2);
  sum += p.x + p.y;
}
const q = mk(3, 4);
q.x += 10;
q.y++;
console.log(sum, q.x, q.y, q.name);
console.log(q);
const o: Record<string, number> = { a: 1 };
o["b"] = 2;
const k = "c";
o[k] = 3;
o.d = 4;
for (let i = 0; i < 12; i++) o["k" + i] = i;
console.log(o.a + o.b + o.c + o.d, o["k11"], o.zz);
console.log({}, { s: "it's", t: 'say "hi"', n: -0, u: undefined, z: null, nested: { deep: { deeper: { deepest: 1 } } } });
console.log({ aaaaaaaaaa: 1111111111, bbbbbbbbbb: 2222222222, cccccccccc: 3333333333, dddddddddd: 4444444444, e: 5 });
console.log({ 1: "one", "two words": 2, ok: true });
