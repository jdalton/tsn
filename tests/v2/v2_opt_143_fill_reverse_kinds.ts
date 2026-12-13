// fill / reverse on number-only array literals that do not escape (v2_opt_140 keeps them unescaped): the runtime's fill and
// reverse move the elements through the generic buffer, so such an array is not allocated with double elements
function filled(n: number): number[] {
  const xs = [0, 0, 0, 0, 0, 0];
  return xs.fill(n, 1, 4);
}
function filledHalf(n: number): number {
  const xs = [0.5, 1.5, 2.5];
  xs.fill(n + 0.25);
  let s = 0;
  for (let i = 0; i < xs.length; i++) s += xs[i];
  return s;
}
function reversed(k: number): number {
  const xs = [1.5, 2, 3, k];
  xs.reverse();
  let s = 0;
  for (let i = 0; i < xs.length; i++) s = s * 3 + xs[i];
  return s;
}
function shifted(k: number): number {
  const xs = [k, 2.5, 3.5];
  const f = xs.shift()!;
  xs.unshift(k * 2);
  return f + xs[0] + xs[1] + xs.length;
}
let t = 0;
for (let r = 0; r < 20; r++) {
  const d = filled(r);
  t += d[2] + filledHalf(r) + reversed(r) + shifted(r + 0.5);
}
console.log(t, filled(7).join(""), filledHalf(1), reversed(9), shifted(1.5));
