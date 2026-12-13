export {};
// UTF-16 semantics: length, indexing, comparison, charCodeAt; literals with non-ASCII and surrogate pairs
const U: any = undefined;
const ascii = "hello";
const latin = "café ñ ÿ";
const cjk = "日本語テキスト";
const emoji = "a😀b";
const esc = "😀|é|\u{1F600}|\x41";
console.log(ascii.length, latin.length, cjk.length, emoji.length, esc.length);
console.log(emoji[0], emoji[1] === "\uD83D", emoji.charCodeAt(1), emoji.charCodeAt(2), emoji.codePointAt(1), emoji.charCodeAt(9));
console.log(latin, cjk, emoji, esc);
console.log([latin, cjk, emoji]);
console.log("a" < "b", "B" < "a", "é" > "z", "😀" > "￿", "日" < "😀", "abc" < "abd", "ab" < "abc", "" < "a");
console.log("é" === "é", cjk === "日本" + "語テキスト", emoji == "a" + "😀" + "b");
// ropes: concatenation in a loop, then reads
let r = "";
for (let i = 0; i < 2000; i++) r += i % 10;
console.log(r.length, r.slice(0, 12), r.charAt(1999), r[1000]);
let w = "";
for (let i = 0; i < 50; i++) w = w + "é日";
console.log(w.length, w.indexOf("日é"), w.slice(-4));
// lone surrogates made at run time
const hi = emoji.slice(0, 2);
console.log(hi.length, hi.charCodeAt(1), [hi], JSON.stringify(hi));
// methods
const s = "  Hello, World! Hello!  ";
console.log(s.trim(), "|" + s.trimStart() + "|", "|" + s.trimEnd() + "|");
console.log(s.indexOf("Hello"), s.indexOf("Hello", 3), s.lastIndexOf("Hello"), s.indexOf("nope"), s.includes("World"), s.includes("world"));
console.log(s.trim().startsWith("Hello"), s.trim().endsWith("!"), "abc".startsWith("b", 1), "abc".endsWith("b", 2));
console.log("abcdef".slice(1, 4), "abcdef".slice(-2), "abcdef".slice(4, 1), "abcdef".substring(4, 1), "abcdef".substring(-3), "abcdef".substr(2, 3));
console.log("a,b,,c".split(","), "abc".split(""), "a b c".split(" ", 2), "abc".split(U), "".split(","), "a😀b".split(""));
console.log("aXbXc".replace("X", "-"), "aXbXc".replaceAll("X", "-"), "abc".replace("b", "[$&|$`|$'|$$]"), "abc".replace("z", "q"));
console.log("x-y-z".replace("-", (m: string, i: number) => "<" + m + i + ">"));
console.log("MiXeD ÄÖÜ ß straße".toUpperCase(), "MiXeD ÄÖÜ ΣΑΣ".toLowerCase(), "İ".toLowerCase().length, "ǅ".toUpperCase());
console.log("5".padStart(3, "0"), "abc".padEnd(8, "12"), "abc".padStart(2), "x".padStart(4), "ab".repeat(3), "".repeat(5) === "");
console.log("abc".charAt(1), "abc".charAt(5) === "", "abc".charCodeAt(0), "abc".at(-1), "abc".at(5), "abc".concat("d", "e"));
console.log(String(123), String(-0), String(null), String(undefined), String(true), String([1, [2, 3]]), String({}), String.fromCharCode(72, 105, 0x1F600), String.fromCodePoint(0x1F600, 97));
console.log(`template ${1 + 1} ${"日本"} ${[1, 2]} ${null}`);
const big = "x".repeat(100000);
console.log(big.length, (big + big).length, (big + "y").indexOf("y"));
