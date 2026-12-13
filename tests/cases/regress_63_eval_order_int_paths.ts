// Bug (in the integer path on master, same kind as bug4 report 2.1 / 2.2): expressions provably integral (length, indexOf, remainder, bitwise,
// Math.min/max, integer division) are generated separately as int64, and the two sides are placed side by side directly into one C expression, with the order determined by the C compiler (gcc often goes right to left);
// for x += f() on a top-level integer variable, where f modifies x, the modified x is used;
// when assigning to an array element, if the index itself is an integral expression with side effects (xs[s.indexOf(next())] = v), the index is evaluated twice.
const log: string[] = [];
function mk(tag: string, s: string): string { log.push(tag); return s; }
function arr(tag: string, n: number): number[] { log.push(tag); const a: number[] = []; for (let i = 0; i < n; i++) a.push(i); return a; }
function num(tag: string, n: number): number { log.push(tag); return n; }
function flush(what: string): void { console.log(what, log.join(">")); log.length = 0; }
// 1. Subtracting / adding / comparing two lengths.
const d1 = mk("a", "hello").length - mk("b", "hi").length;
flush("len-len " + d1);
const d2 = arr("a", 3).length + arr("b", 4).length;
flush("len+len " + d2);
const c1 = mk("a", "xx").length < mk("b", "yyy").length;
flush("len<len " + c1);
const c2 = mk("a", "xx").length === arr("b", 2).length;
flush("len===len " + c2);
// 2. Remainder, multiplication.
const m1 = arr("a", 7).length % mk("b", "abc").length;
flush("len%len " + m1);
const m2 = mk("a", "ab").length * mk("b", "abc").length * mk("c", "abcd").length;
flush("len*len*len " + m2);
// 3. indexOf: receiver, the string to find, the start position.
const i1 = mk("a", "hello world").indexOf(mk("b", "o"));
flush("indexOf " + i1);
let pos = 2;
const i2 = mk("a", "hello world").indexOf(mk("b", "o"), pos);
flush("indexOf from " + i2);
const i3 = mk("a", "hello world").indexOf(mk("b", "o")) + mk("c", "zz").length;
flush("indexOf+len " + i3);
// 4. Bitwise operations.
const b1 = (mk("a", "abc").length | 0) ^ (mk("b", "ab").length << 2);
flush("bits " + b1);
const b2 = ~mk("a", "abc").length & arr("b", 5).length;
flush("bits2 " + b2);
// 5. Math.min / max / floor division.
const mm = Math.min(mk("a", "abc").length, mk("b", "ab").length);
flush("min " + mm);
const mx = Math.max(arr("a", 9).length, mk("b", "ab").length);
flush("max " + mx);
const fd = Math.floor(arr("a", 9).length / mk("b", "ab").length);
flush("floor " + fd);
// 6. charCodeAt
const cc = mk("a", "hello").charCodeAt(mk("b", "xx").length);
flush("charCodeAt " + cc);
// 7. Assignment to an integer variable.
let total = 0;
function bumpTotal(s: string): string { total += 100; return s; }
total += bumpTotal("abc").length;
console.log("total", total);
total = total + bumpTotal("ab").length;
console.log("total", total);
total -= bumpTotal("a").length;
console.log("total", total);
let bits = 5;
function setBits(s: string): string { bits = 1024; return s; }
bits |= setBits("ab").length;
console.log("bits", bits);
bits ^= setBits("abc").length;
console.log("bits", bits);
let k = 0;
k = mk("a", "abcd").length - mk("b", "a").length;
flush("int assign " + k);
const k2 = mk("a", "abcd").length * 10 + mk("b", "ab").length;
flush("int init " + k2);
// 8. Conditions.
if (mk("a", "x").length + mk("b", "yy").length > num("c", 2)) flush("if");
// 9. Used as an index.
const table = [10, 20, 30, 40, 50];
const e1 = table[mk("a", "ab").length + mk("b", "a").length];
flush("index " + e1);
function tbl(tag: string): number[] { log.push(tag); return table; }
const e2 = tbl("a")[mk("b", "abc").length];
flush("index2 " + e2);
tbl("a")[mk("b", "ab").length] = num("c", 99);
flush("store " + table.join(","));
tbl("a")[mk("b", "a").length] += num("c", 5);
flush("store+= " + table.join(","));
let ix = 0;
function nextIx(): number { ix += 1; return ix; }
table[ix] = nextIx();
table[nextIx()] = ix * 100;
table[ix++] = ix;
console.log(table.join(","), ix);
// An index with side effects that is itself an integral expression: must be computed only once.
let calls = 0;
function needle(): string { calls += 1; return "c"; }
table["abcdef".indexOf(needle())] = 7;
console.log(table.join(","), calls);
const got = table["abcdef".indexOf(needle())];
console.log(got, calls);
table["abcdef".indexOf(needle())] += 1;
console.log(table.join(","), calls);
