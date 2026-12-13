// Fuzz bug 1 (seed 12171 and 25 others): % with NaN / Infinity / huge operands. tsn_mod converted the operands with (int64_t)
// before checking their range (undefined behaviour in C; clang in the GC build folded the check away).
const vals: number[] = [NaN, Infinity, -Infinity, 1e21, -1e21, 9.3e18, -9.3e18, 2 ** 53, 2 ** 53 + 2, 0, -0, 1, -1, 3, 7.5, -2.5, parseFloat("a"), 1e300];
const out: string[] = [];
for (const a of vals) {
  for (const b of vals) {
    const r = a % b;
    out.push(Object.is(r, -0) ? "-0" : String(r));
  }
}
console.log(out.join(" "));
console.log(1 % parseFloat("a"), Infinity % 3, 1 % Infinity, -1 % -Infinity, NaN % 1, 1e21 % 0, 0 % [0, 1, 0].findIndex((x) => x !== 0));
