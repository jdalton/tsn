// Substrings of 13 units and more are views of their string (rt/tsn2_str.h tsn2_str_part); one that survives a collection
// and is less than half its string is copied out after it (tsn2_sl_detach). Everything that reads strings must see the same
// units: equality, hashing (Map keys), property keys, comparison, numbers, concatenation, searches, RegExp, JSON, wide text.
const text = "the quick brown fox jumps over the lazy dog; 12345678901234.5 and some more text to slice from";
const wide = "αβγδεζηθικλμνξοπρστυφχψω and latin text after the greek part, long enough";
function part(s: string, a: number, b: number): string { return s.slice(a, b); }
const p1 = part(text, 4, 25), p2 = text.substring(4, 25), p3 = text.substr(4, 21);
console.log(p1, p1 === p2, p2 === p3, p1.length, p1 < p2, p1.localeCompare(p2), p1 > "quick", p1.charCodeAt(3), p1.charAt(20), p1.at(-1));
// Map / Set / property keys
const m = new Map<string, number>();
m.set(p1, 1);
console.log(m.get(p2), m.get(text.slice(4, 26)), m.has("quick brown fox jumps"), new Set([p1, p2, p3]).size);
const o: Record<string, number> = {};
o[p1] = 7; o[text.slice(0, 13)] = 8;
console.log(o["quick brown fox jumps"], o["the quick bro"], Object.keys(o), p1 in o, JSON.stringify(o));
// numbers
const num = text.slice(45, 61);
console.log(num, Number(num), +num, parseFloat(num), parseInt(num), num == "12345678901234.5", text.slice(45, 59) === "12345678901234");
// a part of a part, concatenation, searches
const pp = part(p1, 2, 16);
console.log(pp, pp + "|" + pp, `${pp}-${p1.slice(1)}`, pp.indexOf("own"), p1.includes("fox"), p1.startsWith("quick"), p1.endsWith("jumps"));
console.log(pp.toUpperCase(), pp.split(" "), pp.replace("brown", "red"), pp.trim().length, [pp, p1].join("/"), pp.repeat(2).length);
// wide text: Latin-1 parts of a two-byte string are one-byte strings; wide parts stay views
const w1 = wide.slice(0, 20), w2 = wide.slice(25, 60), w3 = wide.slice(10, 40);
console.log(w1, w1.length, w2, w2 === "latin text after the greek part, lo", w3, w3.charCodeAt(0), w3 === wide.substring(10, 40));
// RegExp results and split pieces
const re = /(\w+) (\w+) (\w+) (\w+)/;
const mt = re.exec(text.slice(10))!;
console.log(mt[0], mt[1], mt[4], mt.index, "a fairly long piece, another fairly long piece, and a third piece".split(", "));
console.log(text.match(/over the (\w+ \w+)/)![1], "first long field value;second long field value".split(/;/), text.replace(/(quick) (brown)/, "$2 $1").slice(0, 20));
console.log(JSON.parse(JSON.stringify({ k: p1, w: w3 })).k === p1, JSON.stringify(p1), String(p1), `${w2}`.length);
// many short-lived parts, and long-lived ones kept after their text is gone (copied out by the collector)
let total = 0, same = 0;
const kept: string[] = [];
for (let i = 0; i < 20000; i++) {
  const big = "item-" + i + "-" + "x".repeat(200) + "-end-" + i;
  const a = big.slice(0, 20), b = big.slice(big.length - 20);
  total += a.length + b.length;
  if (a === big.substring(0, 20)) same++;
  if (i % 1000 === 0) kept.push(b);
}
console.log(total, same, kept.length, kept[3], kept[19], kept.join("").length);
const ks = new Map<string, number>();
for (let i = 0; i < 3000; i++) { const s = ("key-number-" + i + "-suffix-padding").slice(0, 18); ks.set(s, (ks.get(s) ?? 0) + 1); }
console.log(ks.size, ks.get("key-number-123-suf"), ks.get("key-number-2999-su"));
// the rest of a two-byte text again and again (its last wide unit remembered), and split of a part
let src = "abc def ghi jkl mno pqr stu vwx yz ".repeat(40) + "ünïcödé ω end ".repeat(3) + "tail text in latin only, long enough to slice";
const seen: string[] = [];
while (src.length > 20) {
  const cut = src.indexOf(" ") + 1 || src.length;
  const head = src.substring(0, cut);
  if (seen.length < 3 || /[^\x00-\xff]/.test(head)) seen.push(head);
  src = src.substring(cut);
}
console.log(seen.join("|"), src, src.length);
const lines = ("line one of the text\nline two of the text\nωmega line three\n").repeat(30);
const partOf = lines.slice(21, 600);
console.log(partOf.split("\n").length, partOf.split("\n")[1], partOf.split("e").length, partOf.split("").length, partOf.split("\n", 2));
