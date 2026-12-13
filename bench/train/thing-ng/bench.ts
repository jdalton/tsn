// @thi.ng/transducers + @thi.ng/vectors: composable transducer pipelines (map / filter / partition / mapcat / take / reductions / groupBy / histogram / iterators) and vector algebra over generated data.
import * as tx from "@thi.ng/transducers";
import { add, mulN, dot, magSq, normalize, cross3, mixN, distSq, hash as vhash } from "@thi.ng/vectors";
let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let h = 1, acc = 0;
for (let i = 0; i < 1500; i++) {
  const data = Array.from({ length: 200 }, () => rnd(1000));
  const a = tx.transduce(tx.comp(tx.filter((x: number) => x % 3 != 0), tx.map((x: number) => x * 2), tx.take(80)), tx.add(), data);
  const b = [...tx.iterator(tx.comp(tx.partition(4, 2), tx.map((p: number[]) => p.reduce((s, x) => s + x, 0))), data)];
  const c = tx.transduce(tx.comp(tx.mapcat((x: number) => [x, x + 1]), tx.dedupe()), tx.push(), data.slice(0, 50));
  const g = tx.transduce(tx.map((x: number) => x % 7), tx.frequencies(), data);
  const r = [...tx.iterator(tx.scan(tx.add()), data.slice(0, 30))];
  const hist = tx.transduce(tx.map((x: number) => x >> 7), tx.groupByMap({ key: (x: number) => x, group: tx.count() }), data);
  acc += a + b.length + c.length + r.length; h = hash(h, JSON.stringify([...g]) + JSON.stringify([...hist]) + b.slice(0, 5) + r.slice(-3));
  const zipped = [...tx.zip(data.slice(0, 10), tx.range(10), tx.repeat("x"))]; h = hash(h, JSON.stringify(zipped));
  const sorted = tx.transduce(tx.map((x: number) => x), tx.push(), tx.sortedKeys ? data : data); sorted.sort((p: number, q: number) => p - q);
  const vs = Array.from({ length: 30 }, () => [rnd(100) / 10, rnd(100) / 10, rnd(100) / 10]);
  let s = [0, 0, 0]; for (let j = 0; j < vs.length; j++) { s = add([], s, mulN([], vs[j], 0.5)) as number[]; const n = normalize([], vs[j]) as number[]; acc += (dot(n, vs[(j + 1) % 30]) * 1000) | 0; h = hash(h, cross3([], vs[j], vs[(j + 1) % 30]).join() + mixN([], vs[j], vs[(j + 7) % 30], 0.25).join() + distSq(vs[j], s).toFixed(6)); acc += vhash(vs[j]) & 255; }
  h = hash(h, magSq(s).toFixed(6));
}
console.log("acc", acc, "hash", h);
