// Local arrays and temporary arrays are returned when done: after being returned, nothing anywhere may touch it again.
// This test is most useful under check mode (the address checker): returning too early reports an error on the spot.
interface P {
  x: number;
  tag: string;
}
const kept: number[][] = [];
const keptObjs: P[] = [];
let outer: number[] = [];
const later: (() => number)[] = [];
function consume(xs: number[]): number {
  kept.push(xs);
  return xs.length;
}
function give(n: number): number[] {
  const r: number[] = [];
  for (let i = 0; i < n; i++) r.push(i * i);
  return r;
}

let total = 0;
for (let round = 0; round < 6; round++) {
  // Used only within this one loop: index, length, push, join, callback methods
  const local: number[] = [];
  for (let i = 0; i < 20; i++) local.push(i * round);
  const doubled = local.map((v: number) => v * 2);
  const big = doubled.filter((v: number) => v > 30);
  let acc = 0;
  local.forEach((v: number) => {
    acc += v + big.length;
  });
  for (const v of big) acc += v;
  total += acc + doubled[3] + local.length + big.indexOf(40) + local.slice(2, 5).join("").length;

  // Those that escape: assigned to an outer variable, stored into an outer array, passed to a function, captured by a stored closure
  const escA = [round, round + 1];
  outer = escA;
  const escB = [round * 10];
  kept.push(escB);
  const escC = local.map((v: number) => v + 1);
  total += consume(escC);
  const escD = [round, 100];
  later.push(() => escD[0] + escD[1] + escD.length);
  const escE = give(round + 2);
  kept.push(escE.slice(1));
  total += escE[1];

  // The array itself is returned, but the objects inside are still held elsewhere
  const objs: P[] = [];
  for (let i = 0; i < 3; i++) objs.push({ x: round * 3 + i, tag: "t" + round + "-" + i });
  keptObjs.push(objs[1]);
  const names = objs.map((o: P) => o.tag);
  total += names.join("|").length;

  // sort / reverse return themselves
  const s1 = [3, 1, 2];
  s1.sort((a: number, b: number) => a - b);
  const s2 = [9, 8, 7];
  const s2r = s2.reverse();
  kept.push(s2r);
  total += s1[0] + s2[0];

  // Leaving this block partway
  const early = [1, 2, 3];
  if (round === 2) continue;
  if (round === 4) {
    const inner = [round];
    total += inner[0] + early.length;
    if (inner.length > 0) break;
  }
  total += early[round % 3];
}
let keptSum = 0;
for (let i = 0; i < kept.length; i++) for (let j = 0; j < kept[i].length; j++) keptSum += kept[i][j];
let laterSum = 0;
for (let i = 0; i < later.length; i++) laterSum += later[i]();
console.log("loop", total, outer.join(","), kept.length, keptSum, laterSum, keptObjs.map((o: P) => o.tag + o.x).join(","));

// Temporary arrays in the middle of an expression: not fused into a single pass when the callback has side effects, and returned after use
const log: string[] = [];
const src = [4, 8, 15, 16, 23, 42];
src.filter((v: number) => {
  log.push("f" + v);
  return v % 2 === 0;
}).forEach((v: number) => {
  log.push("e" + v);
});
let n1 = 0;
const t1 = src.map((v: number) => {
  n1++;
  return v + n1;
}).length;
const t2 = src.slice(1, 5).map((v: number) => v * 3);
const t3 = src.concat([1, 2]).filter((v: number) => v < 10).reduce((a: number, v: number) => a * 10 + v, 0);
const t4 = src.slice().find((v: number) => v > 15);
const t5 = src.map((v: number) => [v, v + 1]).filter((p: number[]) => p[0] % 2 === 1).map((p: number[]) => p[1]);
console.log("temp", log.join(" "), t1, t2.join(","), t3, t4, t5.join(","));

// Blocks inside functions: local arrays inside if and while; functions that return arrays are unaffected
function blocks(n: number): number[] {
  const out: number[] = [];
  let k = 0;
  while (k < n) {
    const tmp = [k, k * 2, k * 3];
    if (k % 2 === 0) {
      const sq = tmp.map((v: number) => v * v);
      out.push(sq[2]);
    } else {
      const part = tmp.slice(1);
      out.push(part.reduce((a: number, v: number) => a + v, 0));
      if (k === 3) {
        k += 2;
        continue;
      }
    }
    k++;
  }
  return out;
}
function pick(flag: boolean): number[] {
  {
    const a = [1, 2, 3];
    const b = [4, 5, 6];
    if (flag) return a;
    return b.concat(a);
  }
}
console.log("fn", blocks(8).join(","), pick(true).join(","), pick(false).join(","));
