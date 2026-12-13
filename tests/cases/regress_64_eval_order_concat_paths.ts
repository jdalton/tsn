// Bug (in the string-concatenation path on master, same kind as bug4 report 2.1 / 2.3): when one of the two segments being concatenated is a provable integer,
// the two segments are placed side by side directly into tsn_concat's arguments, with the order determined by the C compiler. Three or more segments, and appending to a variable (s += ...), are computed statement by statement and were already correct; guard all of these together:
// read the old value before computing the right-hand side, read a variable that a later call will modify, and do not drop void calls in the concatenation.
const log: string[] = [];
function mk(tag: string, s: string): string { log.push(tag); return s; }
function num(tag: string, n: number): number { log.push(tag); return n; }
function flush(what: string): void { console.log(what, log.join(">")); log.length = 0; }
let n = 3;
// 1. Two segments, one of which is an integer.
const a1 = mk("a", "x") + mk("b", "yy").length;
flush(a1);
const a2 = mk("a", "ab").length + mk("b", "-");
flush(a2);
const a3 = mk("a", "x") + n;
flush(a3);
// 2. Three or more segments.
const b1 = mk("a", "x") + mk("b", "y") + mk("c", "z");
flush(b1);
const b2 = mk("a", "x") + num("b", 1) + mk("c", "z") + num("d", 2);
flush(b2);
const b3 = `${mk("a", "x")}-${num("b", 1)}-${mk("c", "z")}`;
flush(b3);
const b4 = `${mk("a", "x")}${num("b", 1)}`;
flush(b4);
const b5 = `${mk("a", "x").length}${mk("b", "yy").length}`;
flush(b5);
// 3. Appending to a variable: read the old value first.
let s = "s";
function grow(tag: string): string { s += "!"; log.push(tag); return tag; }
s += grow("a");
flush(s);
s = s + grow("b") + grow("c");
flush(s);
s += grow("d") + grow("e");
flush(s);
s += grow("f").length;
flush(s);
// 4. Reading in the concatenation a variable that a later call will modify.
let cur = "v0";
function setCur(v: string): string { cur = v; return "[" + v + "]"; }
const c1 = cur + setCur("v1") + cur;
console.log(c1);
const c2 = cur + setCur("v2");
console.log(c2);
const c3 = `${cur}${setCur("v3")}${cur}`;
console.log(c3);
let cnt = 10;
function bump(): number { cnt += 1; return cnt; }
const c4 = cnt + ":" + bump() + ":" + cnt;
console.log(c4);
const c5 = "n=" + cnt + bump();
console.log(c5);
// 5. Appending to a field.
class Buf { text = "t"; add(x: string): string { this.text += "+"; return x; } }
const buf = new Buf();
buf.text += buf.add("a");
console.log(buf.text);
buf.text = buf.text + buf.add("b") + buf.add("c");
console.log(buf.text);
function getBuf(tag: string): Buf { log.push(tag); return buf; }
getBuf("a").text += mk("b", "z");
flush(buf.text);
// 6. A void call in the concatenation.
function nothing(tag: string): void { log.push(tag); }
const v1 = "x" + nothing("a") + "y" + nothing("b");
flush(v1);
const v2 = `${nothing("a")}|${mk("b", "q")}|${nothing("c")}`;
flush(v2);
// 7. join / numbers.
const parts = [mk("a", "1"), mk("b", "2")].join(mk("c", "-"));
flush(parts);
