// entities' usage: on a long string containing non-ASCII, `re.lastIndex = k; re.exec(s)` searches forward (previously each exec converted the whole subject string to UTF-16, quadratic).
const s = "abcdefghij<é—x😀".repeat(3000);
const re = /[<é😀]/g;
let n = 0, sum = 0;
re.lastIndex = 0;
let m: RegExpExecArray | null;
while ((m = re.exec(s)) !== null) { n++; sum += m.index; }
const t = /[&<>'"]/g; // Each time set lastIndex manually, then test
let k = 0, hits = 0;
while (k < s.length) { t.lastIndex = k; if (!t.test(s)) break; hits++; k = t.lastIndex; }
const u = /[é—]/gu;
let nu = 0;
for (const mm of s.slice(0, 100000).matchAll(u)) nu += mm.index;
console.log(n, sum, hits, nu, s.replace(/é/g, "e").length, s.split(/x/).length);
