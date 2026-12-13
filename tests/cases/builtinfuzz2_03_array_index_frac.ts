// An index argument is first taken through ToIntegerOrInfinity and only then counted back from the end: the fraction is
// truncated toward zero, so -1.5 is -1 (and -0.5, -0.9 are 0) — the runtime used to add the length and truncate afterwards,
// which put `[1,2,3].slice(-1.5)` at 1 instead of 2 and `slice(-0.5)` at 2 instead of 0. All the index-taking methods and the
// indexOf/lastIndexOf/includes start position (rt/tsn_rt.h: tsn_clamp_idx, tsn_from_idx, tsn_last_from) are covered here, with
// the values on both sides of every boundary.
const xs: number[] = [1, 2, 3, 4, 5];
const IDX: number[] = [-0, 0, 0.5, 1.5, 2.9, -0.5, -0.9, -1.5, -2.5, -4.9, -5, -5.5, -10, 10, -Infinity, Infinity, NaN];
const show = (v: any): string => (v === undefined ? "undefined" : JSON.stringify(v));
for (const i of IDX) {
  console.log(String(i)
    + " slice " + show(xs.slice(i))
    + " slice2 " + show(xs.slice(1, i)) + " " + show(xs.slice(i, -1))
    + " at " + show(xs.at(i))
    + " iof " + xs.indexOf(3, i) + " liof " + xs.lastIndexOf(2, i) + " incl " + xs.includes(3, i)
    + " fill " + show(xs.slice().fill(9, i)) + " fill2 " + show(xs.slice().fill(9, i, 4))
    + " cw " + show(xs.slice().copyWithin(i, 1)) + " cw2 " + show(xs.slice().copyWithin(0, i))
    + " splice " + show((() => { const a = xs.slice(); const r = a.splice(i, 2); return [r, a]; })())
    + " splice0 " + show((() => { const a = xs.slice(); const r = a.splice(i, 0, 7); return [r, a]; })()));
}
// the same through a dynamic receiver (a `any` holding a number array): same runtime helpers
const dyn: any = xs;
for (const i of [-1.5, -0.5, 1.5, -2.5]) {
  console.log("dyn " + String(i) + " slice " + show(dyn.slice(i)) + " at " + show(dyn.at(i)) + " iof " + dyn.indexOf(3, i));
}
// a string receiver uses the same rules (String.prototype.slice/substring are separate code paths)
console.log("str " + show("abcde".slice(-1.5)) + " " + show("abcde".slice(-0.5)) + " " + show("abcde".substring(1.5, -1.5)));
