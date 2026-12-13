// fuse.js's convertMaskToIndices: the parameter is ArrayLike<number>, and what is passed in is number[] and Uint8Array
function runs(mask: ArrayLike<number> = [], from: number = 0, to: number = mask.length): [number, number][] {
  const out: [number, number][] = [];
  let start = -1;
  let i = from;
  for (; i < to; i += 1) {
    const m = mask[i];
    if (m && start === -1) start = i;
    else if (!m && start !== -1) { out.push([start, i - 1]); start = -1; }
  }
  if (mask[i - 1] && start !== -1) out.push([start, i - 1]);
  return out;
}
const a: number[] = [0, 1, 1, 0, 1];
const u = new Uint8Array(6);
u[2] = 1; u[3] = 1; u[5] = 1;
console.log(JSON.stringify(runs(a)), JSON.stringify(runs(u)), JSON.stringify(runs(u, 3)), JSON.stringify(runs()));
function sum(x: ArrayLike<number>): number { let s = 0; for (let i = 0; i < x.length; i++) s += x[i]; return s; }
console.log(sum(a), sum(u), sum(new Float64Array([1.5, 2])), sum({ length: 2, 0: 3, 1: 4 }));
