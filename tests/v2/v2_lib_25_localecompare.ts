export {};
// String.prototype.localeCompare on ASCII strings: ICU root collation (punctuation < digits < letters, case second)
const words = ["banana", "Apple", "apple", "_x", "-x", "x-y", "xy", "x y", "Zebra", "zebra", "10", "9", "a1", "A1",
  "a\tb", "ab", "a\u0001b", "", " ", "!", "~", "$", "#tag", "@me", "a.b", "a,b", "AB", "Ab", "aB", "ab!", "hello world",
  "Hello World", "hello-world", "hello_world", "a~", "a{", "a[", "(x)", "\\", "/", "*", "+1", "=", "<", ">", "|", "'q'", "\"q\""];
console.log(words.slice().sort((a, b) => a.localeCompare(b)));
let seed = 7;
const rnd = (): number => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const alph = "aAbB0 9-_.,zZ\u0001\t!~";
let sum = 0, line = "";
for (let i = 0; i < 4000; i++) {
  const g = (): string => { let s = ""; const n = Math.floor(rnd() * 5); for (let k = 0; k < n; k++) s += rnd() < 0.2 ? String.fromCharCode(Math.floor(rnd() * 128)) : alph[Math.floor(rnd() * alph.length)]; return s; };
  const r = g().localeCompare(g());
  sum += r * (i % 7 + 1); if (i < 60) line += r < 0 ? "<" : r > 0 ? ">" : "=";
}
console.log(line, sum);
console.log("a".localeCompare("B"), "b".localeCompare("A"), "a".localeCompare("A"), "A".localeCompare("a"), "x".localeCompare("x"));
console.log("a".localeCompare("b", "en"), "a".localeCompare("b", "en-US"), "a\u0000".localeCompare("a"));
try { String.prototype.localeCompare.call(null as any, "x"); } catch (e) { console.log((e as Error).message); }
