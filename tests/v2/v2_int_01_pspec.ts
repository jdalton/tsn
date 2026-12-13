// Parameter clones by declared / inferred kinds (src/predict_pspec.rs): the entry tests the arguments, anything else
// runs the generic body. Also `typeof` narrowing in the solve and `s[i]` on proven strings (IPred::StrElem).

function classify(c: number): number {
  // called with char codes (int32) in a loop: an int32 clone
  if (c >= 48 && c <= 57) return c - 48;
  if ((c | 32) >= 97 && (c | 32) <= 122) return 100 + ((c | 32) - 97);
  return c * 2 + 1;
}

function scale(x: number, k: number): number {
  let s = 0;
  for (let i = 0; i < 4; i++) s += x * k + i;
  return s;
}

function label(s: string, n: number): string {
  // declared string, given undefined by a caller that lies (as yaml's lexer does): the generic body
  let out = "";
  for (let i = 0; i < n; i++) out += s.length > 2 ? s[i % s.length] : "?";
  return out;
}

function count(s: string): number {
  let n = 0;
  for (let i = 0; i < s.length; i++) if (s[i] === "a") n++;
  return n;
}

let acc = 0;
const text = "Hello, World 0123456789 abcxyz";
for (let r = 0; r < 200; r++) {
  for (let i = 0; i < text.length; i++) acc += classify(text.charCodeAt(i));
}
console.log(acc);
// out of int32, fractional, -0, NaN: the generic body
console.log(classify(2147483647 + 1), classify(2.5), Object.is(classify(-0), 1), classify(NaN));
console.log(classify(-2147483648), classify(-2147483649));
console.log(scale(3, 4), scale(0.5, 3), scale(1e308, 10), scale(-0, 1));
console.log(label("abcdef", 8));
console.log(label((undefined as any) as string, 0));
try {
  console.log(label((undefined as any) as string, 2));
} catch (e) {
  console.log("TypeError", (e as Error).constructor === TypeError);
}
console.log(label((42 as any) as string, 3));
console.log(count("banana"), count(""), count("aaa"));

// typeof narrowing
function trimIt(v: unknown): string {
  if (typeof v !== "string") return "not a string: " + typeof v;
  return v.trim() + "|" + v.length;
}
console.log(trimIt("  x  "), trimIt(3), trimIt(undefined), trimIt({ trim: () => "obj" }));
function numOr(v: string | number): number {
  if (typeof v === "number") return v + 1;
  return v.length;
}
let t = 0;
for (let i = 0; i < 100; i++) t += numOr(i % 2 ? i : "ab" + i);
console.log(t);

// s[k] on a string: in range, out of range, fractional, negative, -0, NaN
const s = "abc";
const keys = [0, 1, 2, 3, -1, 1.5, -0, NaN, Infinity];
const got: string[] = [];
for (const k of keys) got.push(String(s[k]));
console.log(got.join(","));
let units = 0;
for (let i = 0; i < 1000; i++) if (text[i % 40] === "o") units++;
console.log(units);

// s[k] === "c" (only compared with one-unit constants): every key kind, a surrogate unit, a rope
function scanTo(str: string, from: number): number {
  let i = from;
  while (i < str.length && str[i] !== '"' && str[i] !== "\\") i++;
  return i;
}
console.log(scanTo('ab"cd', 0), scanTo("ab\\c", 0), scanTo("abcd", 1), scanTo("", 0));
function isQ(str: string, k: number): boolean {
  return str[k] === '"';
}
const qs = '"x"';
console.log([0, 1, 2, 3, -1, 0.5, -0, NaN, Infinity, 2.0].map((k) => isQ(qs, k)).join(","));
let rope = "";
for (let i = 0; i < 50; i++) rope += i % 7 ? "a" : '"';
let qn = 0;
for (let i = 0; i < rope.length; i++) if (rope[i] === '"') qn++;
console.log(qn);
const emoji = "x\u{1F600}y";
function isHigh(str: string, k: number): boolean {
  return str[k] === "\uD83D" || str[k] !== str[k];
}
console.log(isHigh(emoji, 1), isHigh(emoji, 2), isHigh(emoji, 0));
function skipWs(str: string, from: number): number {
  let i = from;
  while (i < str.length && " \n\r\t".includes(str[i])) i++;
  return i;
}
console.log(skipWs("  \n\tx", 0), skipWs("x", 0), skipWs("   ", 1), skipWs("", 0));
function inUndef(str: string, k: number): boolean {
  return "xundefinedx".includes(str[k]);
}
console.log(inUndef("ab", 5), inUndef("ab", 0), inUndef("nd", 1), inUndef("ab", 0.5));

// `(h * 31 + c) | 0` with `c = s.charCodeAt(i)` under `i < s.length`: integers throughout; past the end: NaN
function hashOf(str: string, rounds: number): number {
  let h = 0;
  for (let r = 0; r < rounds; r++) for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return h;
}
const hk: [string, (x: string) => number][] = [["h", (x) => hashOf(x, 3)]];
for (const [n, f] of hk) console.log(n, f("héllo wörld 😀".repeat(20)), f(""));
function hashPast(str: string): number {
  let h = 7;
  for (let i = 0; i <= str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return h;
}
console.log(hashPast("abc"), hashPast(""));
function lcg(n: number): number {
  let x = 12345;
  for (let k = 0; k < n; k++) x = (x * 1103515245 + 12345) & 0x7fffffff;
  return x;
}
console.log(lcg(1000));
