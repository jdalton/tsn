// ??= / ||= / &&= on array elements at property indices (fractional, negative): read the property honestly, write it back.
const ys: (number | undefined)[] = [1, undefined, 3];
ys[1.5] ??= 7; ys[1.5] ??= 8; ys[-1] ||= 4; ys[1] ??= 9; ys[0] &&= 5;
console.log(JSON.stringify(ys), ys[1.5], ys[-1], ys.length);
const ss: (string | undefined)[] = ["a"];
ss[0.5] ??= "x"; ss[0.5] ??= "y";
console.log(ss[0.5], ss.length);
const ns: number[] = [0, 2];
ns[0] ||= 6; ns[1] &&= 7;
console.log(JSON.stringify(ns));
