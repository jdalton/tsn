export {};
// elements kinds (rt/tsn2_arr.h): every transition path, holes, -0, NaN, length writes, delete, integrity levels,
// prototype changes, named keys, proxies and inspect output must be exactly what Node prints

// int32 → double → value, packed → holey
const a: any[] = [1, 2, 3];
a.push(4);
a[1] = 2.5;
a[2] = -0;
console.log(a, 1 / a[2] === -Infinity, a.length);
a[6] = 7;
console.log(a, 5 in a, a[5], a.length);
a[0] = "s";
console.log(a, a.indexOf(7), a.join("|"));
delete a[3];
console.log(a, 3 in a);

// NaN and Infinity in double arrays; holes next to NaN
const d: number[] = [1.5, NaN, Infinity, -Infinity];
d[6] = NaN;
console.log(d, d.indexOf(NaN), d.includes(NaN), Number.isNaN(d[1]), 4 in d, d[4]);
const f64 = new Float64Array(2);
const dv = new DataView(f64.buffer);
dv.setUint32(0, 0x7ff40000, false); dv.setUint32(4, 1, false);   // a signalling NaN bit pattern
const fromTa = [f64[0], 1.25];
fromTa.length = 4;
console.log(fromTa, Number.isNaN(fromTa[0]), 2 in fromTa, fromTa.indexOf(fromTa[0]));
const nanArr: number[] = [];
nanArr.push(0 / 0, Math.sqrt(-1), 2.5);
nanArr[5] = 1;
console.log(nanArr, Object.keys(nanArr));

// length writes: grow (holes), shrink, regrow
const l: number[] = [1, 2, 3, 4];
l.length = 2;
l.length = 5;
console.log(l, l.length, Object.keys(l));
l[3] = 0.5;
console.log(l);

// integrity levels keep working across kinds
const fz = Object.freeze([1, 2, 3]);
try { (fz as any)[0] = 1.5; } catch (e) { console.log((e as Error).message); }
console.log(fz, Object.isFrozen(fz));
const sl: any[] = Object.seal([1, 2.5]);
sl[0] = "x";
console.log(sl, Object.isSealed(sl), Object.isFrozen(sl));
const ne: any[] = Object.preventExtensions([1, 2]);
ne[1] = {};
try { ne.push(3); } catch (e) { console.log((e as Error).message); }
console.log(ne);

// named keys and prototype changes survive transitions
const nk: any = [1, 2];
nk.tag = "t";
nk[1] = 2.5;
nk[2] = "s";
console.log(nk, nk.tag, Object.keys(nk));
const proto = { extra: 1 };
const pa: any = [1, 2];
Object.setPrototypeOf(pa, Object.assign(Object.create(Array.prototype), proto));
pa[0] = 0.5;
pa[1] = null;
console.log(pa.extra, pa[0], pa[1], pa.length, Array.isArray(pa));

// proxies over arrays of each kind
const pi = new Proxy([1, 2, 3], {});
pi[1] = 4.5;
console.log(pi, pi.length, pi[1]);

// natives on every kind
const ints = [5, 3, 9, 1];
console.log(ints.slice(1), (ints as any[]).concat([2.5], ["q"]), ints.map((x) => x * 1.5), ints.filter((x) => x > 2));
ints.sort((x, y) => x - y);
ints.reverse();
console.log(ints, ints.splice(1, 2, 0.25, 7, 8), ints);
ints.unshift(-1);
console.log(ints, ints.shift(), ints.pop(), ints);
console.log([...ints, ...[1.5, , 3]], Array.from([1, , 3]), [1, 2, 3].fill(0.5, 1));
const sp = [1, 2];
const sp2 = [...sp, 3.5];
console.log(sp2, Math.max(...sp2), [0, 1].reduce((x, y) => x + y, 0.5));
console.log([[1, 2], [3.5]].flat(), [3, 1, 2].indexOf(2), [1.5, 2.5].lastIndexOf(2.5));
console.log(JSON.parse("[1, 2.5, -0, 1e300]"), JSON.stringify([1, -0, 2.5, NaN]));

// inspect of every kind, holes included
console.log([1, , 3], [1.5, , 3], ["a", , 3], [, , ,], [], new Array(3), [-0, 0]);
const big: number[] = [];
for (let i = 0; i < 120; i++) big.push(i % 7 === 0 ? i / 2 : i);
console.log(big);

// a loop over a number array (specialized accesses when the site is proven)
function sum(n: number): number {
  const xs: number[] = [];
  for (let i = 0; i < n; i++) xs.push(i * 0.5);
  for (let i = 0; i < n; i += 3) xs[i] = xs[i] + 1;
  xs[n + 2] = 4;
  let s = 0;
  for (let i = 0; i < xs.length; i++) {
    const v = xs[i];
    if (v !== undefined) s += v;
  }
  return s;
}
console.log(sum(1000), sum(0));
function lit(): number {
  const ys = [1, 2.5, 3];
  ys[1] = 0 / 0;
  ys.push(Infinity);
  return ys.length + (Number.isNaN(ys[1]) ? 1 : 0);
}
console.log(lit());
