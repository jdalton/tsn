// Bug (in the string-indexing path on master, same kind as bug4 report 2.1 / 2.5): the string and the index in f()[g()] (where f returns a string)
// are placed side by side directly into one call's arguments, with the order determined by the C compiler; Number(s[i]) and parseInt(s[i]) halt the program directly when i is out of bounds (Node gives NaN).
// Also guard the order of the receiver and each argument in string methods, out-of-bounds reads on arrays and strings, and regexes.
const log: string[] = [];
function flush(what: string): void { console.log(what, log.join(">")); log.length = 0; }
function mk(tag: string, s: string): string { log.push(tag); return s; }
function num(tag: string, n: number): number { log.push(tag); return n; }
// 1. s[i]
const c1 = mk("a", "hello")[num("b", 1)];
flush("idx " + c1);
const c2 = mk("a", "hello")[num("b", 9)] ?? mk("c", "none");
flush("idx?? " + c2);
const c3 = mk("a", "hi")[num("b", 0)] + mk("c", "yo")[num("d", 1)];
flush("idx+idx " + c3);
// 2. The method's receiver and arguments.
const m1 = mk("a", "hello world").slice(num("b", 1), num("c", 4));
flush("slice " + m1);
const m2 = mk("a", "a-b-c").split(mk("b", "-")).join(mk("c", "+"));
flush("split/join " + m2);
const m3 = mk("a", "abc").padStart(num("b", 6), mk("c", "*"));
flush("padStart " + m3);
const m4 = mk("a", "aXbXc").replace(mk("b", "X"), mk("c", "_"));
flush("replace " + m4);
const m5 = mk("a", "abc").concat(mk("b", "d"), mk("c", "e"));
flush("concat " + m5);
const m6 = mk("a", "abcabc").lastIndexOf(mk("b", "c"), num("c", 4));
flush("lastIndexOf " + m6);
const m7 = mk("a", "abc").startsWith(mk("b", "b"), num("c", 1));
flush("startsWith " + m7);
const m8 = mk("a", "ab").repeat(num("b", 2)) + mk("c", "!");
flush("repeat " + m8);
const m9 = String.fromCharCode(num("a", 72), num("b", 105));
flush("fromCharCode " + m9);
const m10 = mk("a", "abcdef").substring(num("b", 4), num("c", 1));
flush("substring " + m10);
const m11 = mk("a", "héllo").charAt(num("b", 1)) + mk("c", "x").charCodeAt(num("d", 0));
flush("charAt " + m11);
const m12 = mk("a", "a,b").includes(mk("b", ","), num("c", 0));
flush("includes " + m12);
// 3. Out-of-bounds reads.
const word = "abc";
const ch = word[5];
console.log(ch === undefined, ch ?? "dflt", typeof ch);
console.log(word[1], word[7] === undefined, "x" + word[7]);
const words = ["one", "two"];
const w = words[5];
console.log(w === undefined, w ?? "dflt", `${words[9]}`, words[3] ?? "none");
console.log(Number(word[9]), parseInt(word[9]), isNaN(Number(word[9])));
const digits = "12";
console.log(Number(digits[0]) + Number(digits[1]), Number(digits[5]));
// 4. Comparison.
const cmp = mk("a", "abc") < mk("b", "abd");
flush("cmp " + cmp);
const eq = mk("a", "abc") === mk("b", "abc");
flush("eq " + eq);
// 5. Regex.
const re = /(\d+)-(\d+)/;
const mm = re.exec(mk("a", "10-20"));
flush("exec " + (mm ? mm[1] + mm[2] : "no"));
const t = /b/.test(mk("a", "abc")) && mk("b", "abc").includes(mk("c", "c"));
flush("test " + t);
const rp = mk("a", "a1b22").replace(/\d+/g, mk("b", "#"));
flush("re replace " + rp);
