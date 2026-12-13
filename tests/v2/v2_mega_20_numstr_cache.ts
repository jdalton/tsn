// ToString of numbers, the cases a number-string cache must get right (tried in REPORT-v2mega round 3, not kept): the
// same numbers again and again, numbers whose bits collide in a 256-entry table, -0 / NaN / infinities / huge / tiny /
// fractional values, strings used as keys and compared after collections, and allocation between uses.
const vals: number[] = [0, -0, 1, -1, 9, 10, 255, 256, 1e21, 1e-7, 0.1, 0.5, -12.25, 3.14159, NaN, Infinity, -Infinity, 2 ** 53, 2 ** 53 + 2, 123456789.125, 5e-324, 1.7976931348623157e308];
let out = "";
for (let r = 0; r < 3; r++) for (const v of vals) { const s = `${v}`; if (r === 2) out += s + "|" + String(v) + "|" + (v + "") + ","; }
console.log(out);
// many distinct numbers: every slot replaced many times; each result checked against a fresh formatting
let bad = 0, len = 0;
const keep: string[] = [];
for (let i = 0; i < 20000; i++) {
  const x = (i % 7 === 0) ? i * 0.5 : (i % 5 === 0 ? -i : i * 1000003 % 9973);
  const s = `${x}`;
  if (s !== x.toString() || Number(s) !== x && !(x !== x)) bad++;
  len += s.length;
  if (i % 997 === 0) keep.push(s);
  if (i % 50 === 0) { const junk: any[] = []; for (let j = 0; j < 100; j++) junk.push({ j, s: "x" + j }); }
}
console.log(bad, len, keep.join(" "));
// as keys of objects and maps
const o: any = {};
const m = new Map<string, number>();
for (let i = 0; i < 300; i++) { const k = `${i % 37}`; o[k] = (o[k] ?? 0) + 1; m.set(`${(i % 11) / 4}`, i); }
console.log(Object.keys(o).length, o["5"], [...m.keys()].join(","));
console.log(`${-0}` === "0", Object.is(Number(`${-0}`), 0), `${[1, 2.5, -3]}`, `${0.1 + 0.2}`);
