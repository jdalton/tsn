// Fuzz bug 8 (seeds 12206, 12777, 12914): charCodeAt / codePointAt can give NaN / undefined; a field, array element, return value or
// captured variable fed by it must not be inferred integer (it stopped with "inferred integer is nan").
type HasA = { a: number };
type HasB = { b: string };
function pick(x: HasA | HasB): string { return "a" in x ? "A" + x.a : "B" + x.b; }
const xs: number[] = [1, 2, 3];
const u8 = new Uint8Array(2);
let i = 7;
console.log(pick({ a: "".codePointAt(0) ?? -1 }), pick({ a: "ab".charCodeAt(i) }));
class C { f: number = 0; }
const c = new C(); c.f = "x".charCodeAt(3); console.log(c.f);
const arr: number[] = [0]; arr[0] = "".charCodeAt(0); console.log(arr[0]);
function r(s: string): number { return s.charCodeAt(5); }
console.log(r("a"), r("abcdefg"));
let cap = 0; const setc = (s: string) => { cap = s.charCodeAt(2); }; setc("a"); console.log(cap);
let loc = "q".charCodeAt(4); console.log(loc + 1);
