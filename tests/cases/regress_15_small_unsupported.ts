// Not-yet-supported items from section 3 of both reports that are small to implement: void expressions, several Math constants, string substr / at, Object.is.
let hits = 0;
function bump(): number { hits += 1; return hits; }
void bump();
void bump();
const nothing = void 0;
console.log(hits, nothing === undefined);
[1, 2, 3].forEach((x) => void bump());
console.log(hits);

console.log(Math.LN2, Math.LN10, Math.LOG2E, Math.LOG10E, Math.SQRT2, Math.SQRT1_2);
console.log(Math.round(Math.log(100) / Math.LN10), Math.round(Math.SQRT2 * Math.SQRT2));

const s = "abcdef";
console.log(s.substr(1, 3), s.substr(-2), s.substr(2), s.substr(0, 0), s.substr(4, 100), s.substr(-100, 2), s.substr(3, -1), s.substr(10));
console.log(s.substr(1.9, 2.9), s.substr(NaN, 2), "".substr(0, 1) === "");
console.log(s.at(0), s.at(-1), s.at(5), s.at(6), s.at(-6), s.at(-7), s.at(1.7));
const last = s.at(-1);
console.log(last === undefined ? "none" : last.toUpperCase(), (s.at(99) ?? "?") + "!");

interface Pt { x: number }
const p: Pt = { x: 1 };
const q: Pt = { x: 1 };
const xs = [1, 2];
console.log(Object.is(NaN, NaN), Object.is(0, -0), Object.is(-0, -0), Object.is(1, 1), Object.is(1, 2));
console.log(Object.is("a", "a"), Object.is("a", "b"), Object.is(1, "1"), Object.is(true, true), Object.is(null, undefined), Object.is(undefined, undefined));
console.log(Object.is(p, p), Object.is(p, q), Object.is(xs, xs), Object.is(xs, [1, 2]), Object.is(0 / 1, 0 * -1));
