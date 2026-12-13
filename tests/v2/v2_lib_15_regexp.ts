export {};
// RegExp: literals, constructor, flags, lastIndex, exec / test results, named groups, Unicode, and the String methods.

// literals and the constructor
const r1 = /a(b)?c/;
console.log(r1, r1.source, r1.flags, String(r1), r1.toString());
console.log(r1.exec("xxacabc"));
console.log(r1.exec("zzz"));
console.log(r1.test("abc"), r1.test("ab"));
const r2 = new RegExp("x+", "gi");
console.log(r2, r2.global, r2.ignoreCase, r2.multiline, r2.sticky, r2.unicode, r2.dotAll, r2.hasIndices);
console.log(RegExp("a/b"), new RegExp("").source, new RegExp("\n").source, new RegExp("[/]").source);
const r3 = RegExp(r2);
console.log(r3 === r2, new RegExp(r2) === r2, new RegExp(r2, "m").flags, new RegExp(r2).flags);
console.log(/a/dgimsy.flags, typeof /a/, /a/ instanceof RegExp, Object.prototype.toString.call(/a/));
console.log([/a/g, /b/], { re: /c/i });
console.log(JSON.stringify({ r: /x/ }), `${/t/m}`, "" + /p/);

// each evaluation of a literal is a new object
function mk() { return /q/g; }
const m1 = mk(), m2 = mk();
console.log(m1 === m2, m1.lastIndex, m2.lastIndex);

// lastIndex with g and y
const g = /o/g;
const s = "foo boo";
let m: RegExpExecArray | null;
while ((m = g.exec(s)) !== null) console.log(m[0], m.index, g.lastIndex);
console.log(g.lastIndex);
const y = /a/y;
console.log(y.test("aab"), y.lastIndex, y.test("aab"), y.lastIndex, y.test("aab"), y.lastIndex);
y.lastIndex = 1;
console.log(y.exec("bab"), y.lastIndex);
const ng = /b/;
ng.lastIndex = 5;
console.log(ng.exec("abc")!.index, ng.lastIndex);
g.lastIndex = 100;
console.log(g.exec(s), g.lastIndex);

// flags i m s
console.log(/HELLO/i.test("say hello"), /^b/m.exec("a\nb")!.index, /^b/.test("a\nb"));
console.log(/a.b/.test("a\nb"), /a.b/s.test("a\nb"));

// named groups and indices
const date = /(?<y>\d{4})-(?<m>\d\d)-(?<d>\d\d)?/;
const dm = date.exec("on 2024-05-")!;
console.log(dm);
console.log(dm.groups!.y, dm.groups!.d);
const di = /(a)(?<n>b)?/d.exec("xab")!;
console.log(di);
console.log(di.indices);

// non-ASCII and surrogate pairs
console.log(/é+/.exec("caféé!"));
console.log(/中(文)/.exec("学中文"));
console.log("😀x".match(/./g), "😀x".match(/./gu));
console.log(/^.$/.test("😀"), /^.$/u.test("😀"), /\u{1F600}/u.test("a😀"));
console.log("a😀b".split(/(?:)/u), "a😀b".split(""));
console.log("ÀB".replace(/à/i, "a"), /[à-ÿ]+/.exec("xÿàz"));

// match / matchAll / search
console.log("a1b22c333".match(/\d+/g), "abc".match(/\d/g), "abc".match(/(b)(c)/));
console.log("abc".match("b"), "a.c".search("."), "abc".search(/c/), "abc".search(/z/));
const re4 = /x/g;
re4.lastIndex = 2;
console.log("axbx".search(re4), re4.lastIndex);
console.log([..."a1b2c3".matchAll(/[a-z](\d)/g)].map((x) => x[1] + "@" + x.index));
for (const mm of "k=1;j=2".matchAll(/(?<key>\w)=(?<val>\d)/g)) console.log(mm.groups!.key, mm.groups!.val, mm.index);
console.log(Array.from("aaa".matchAll(/a*?/g)).length);

// replace / replaceAll
console.log("abc".replace(/x*/g, "-"));
console.log("aaa".replace(/a/, "b"), "aaa".replace(/a/g, "b"), "aaa".replaceAll(/a/g, "c"));
console.log("John Smith".replace(/(\w+)\s(\w+)/, "$2, $1"));
console.log("abc".replace(/b/, "[$&|$`|$'|$$|$0|$9]"));
console.log("abcdefghijk".replace(/(a)(b)(c)(d)(e)(f)(g)(h)(i)(j)(k)/, "$11-$10-$01-$1-$100"));
console.log("ab".replace(/(a)/, "$10"), "ab".replace(/(a)/, "$2"));
console.log("2024-05".replace(/(?<y>\d+)-(?<m>\d+)/, "$<m>/$<y> $<zz>|$<y"));
console.log("2024-05".replace(/(\d+)-(\d+)/, "$<m>"));
console.log("a-b-c".replace(/-/g, (x, off, str) => `[${x}${off}${str.length}]`));
console.log("x1y2".replace(/([a-z])(\d)/g, (all, l, d, off) => `${d}${l}${off}${all}`));
console.log("k:v".replace(/(?<a>\w):(?<b>\w)/, (...args) => JSON.stringify(args)));
console.log("aXbX".replace(/(x)|(b)/gi, (m0, p1, p2) => `<${p1}|${p2}>`));
console.log("😀😀".replace(/(?:)/gu, "-"), "😀".replace(/(?:)/g, "-").length);
const rl = /a/g;
rl.lastIndex = 3;
console.log("banana".replace(rl, "o"), rl.lastIndex);

// split
console.log("".split(/,/), "".split(/x*/), "a,b,".split(/,/), "a, b ,c".split(/\s*,\s*/));
console.log("a1b2c".split(/(\d)/), "a1b2c".split(/(\d)/, 2), "a1b2c".split(/\d/, 0));
console.log("abc".split(/(?:)/), "abc".split(/b*/), "test".split(/(t)?/));
console.log("A<B>bold</B>and<CODE>coded</CODE>".split(/<(\/)?([^<>]+)>/));
console.log("one  two".split(/ /), "x".split(/x/), "xax".split(/x/));

// more engine features: backreferences, lookaround, lazy quantifiers, classes, two-byte subjects with u / y
console.log(/(\w)\1/.exec("abccd"), /(?<=\$)\d+/.exec("cost $42"), /\d+(?!px)/.exec("12px 34em"));
console.log("<a><b>".match(/<.+?>/g), /[^\s]+/.exec("  héllo wörld  ")![0], /\bWORLD\b/i.test("hello world"));
const pair = /\ude00/u;
console.log(pair.test("😀"), /\ude00/.test("😀"));
const yu = /./uy;
yu.lastIndex = 1;
console.log(yu.exec("😀ab"), yu.lastIndex);
const gs = /😀/g;
console.log("x😀y😀".replace(gs, "!"), gs.lastIndex, "中😀文".split(/(?:)/u).length, "Ünïcödé".match(/[a-zäöüï]+/gi));
console.log("aaa".lastIndexOf("a"), "abcabc".replace(/(?<first>a)/g, "[$<first>]"), "tel: 555-1234".replace(/\D/g, ""));
console.log("one two".replace(/(\w+) (\w+)/, (m0: string, a: string, b: string) => b.toUpperCase() + " " + a), "abc".replace(/b/, () => "$&"));
