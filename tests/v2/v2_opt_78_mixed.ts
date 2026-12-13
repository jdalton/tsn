export {};
// A number the code holds unboxed (a counter) against a value of unknown type: `<`, `<=`, `>`, `>=`, `===`, `!==` and `+`
// with the number on either side. Strings, objects with valueOf (called once per comparison, in order), BigInts,
// undefined, null, NaN, -0.
const log: string[] = [];
const vals: any[] = [3, "3", "abc", "", undefined, null, true, NaN, -0, 2.5, { valueOf() { log.push("v"); return 4; } }, [5], "10"];
function rows(bound: any): string {
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += (i < bound ? "a" : "-") + (i <= bound ? "b" : "-") + (i > bound ? "c" : "-") + (i >= bound ? "d" : "-");
    out += (bound < i ? "e" : "-") + (bound <= i ? "f" : "-") + (bound > i ? "g" : "-") + (bound >= i ? "h" : "-");
    out += (i === bound ? "i" : "-") + (i !== bound ? "j" : "-") + (bound === i ? "k" : "-");
    out += "|" + String(i + bound) + "|" + String(bound + i) + " ";
  }
  return out;
}
for (const v of vals) console.log(rows(v));
console.log(log.length);
// a loop bound that is not a number: compared through ToPrimitive each turn
let n = 0;
const lim: any = { valueOf() { n++; return 3; } };
for (let i = 0; i < lim; i++) n += 10;
console.log(n);
// -0 and NaN as the double side
const z = -0 * 1, nan = 0 / 0;
const w: any = 0;
console.log(z === w, z < w, z <= w, nan === nan, nan < (w as any), nan >= w, Object.is(z + w, 0));
try {
  const b: any = 1n;
  let k = 0;
  for (let i = 0; i < 2; i++) k = i + b;
  console.log(k);
} catch (e) {
  console.log((e as Error).constructor.name);
}
