// Test the u flag: match emoji and CJK characters by code point, and use \p{...} property classes to separate letters, digits, and punctuation.
const s = "价格：¥1,280（含税）👍 great 😀😀 café №5";

console.log((s.match(/\p{Script=Han}+/gu) ?? []).join("|"));
console.log((s.match(/\p{L}+/gu) ?? []).join("|"));
console.log((s.match(/\p{N}+/gu) ?? []).join("|"));
console.log((s.match(/\p{Emoji_Presentation}/gu) ?? []).length);
console.log(s.replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " "));

// Without u, . matches only half of a surrogate pair; with u, it matches the whole emoji.
const face = "😀";
console.log(face.length, face.match(/./g)!.length, face.match(/./gu)!.length);
console.log(/^.$/.test(face), /^.$/u.test(face), /^..$/.test(face));
console.log("a😀b".split(/(?:)/u).length, "a😀b".split(/(?:)/).length);
console.log("😀x😀".replace(/\u{1F600}/gu, "[grin]"));
console.log(/\u{1F44D}/u.test(s), /[一-鿿]/.test(s), /[😀-😂]/u.test("😁"));

// Positions are counted in UTF-16 code units.
const m = /great/.exec(s);
console.log(m ? m.index : -1, s.search(/👍/u), s.search(/great/));
const re = /😀/gu;
re.test(s);
console.log(re.lastIndex);
const all = [...s.matchAll(/\p{Lu}|\p{Sc}/gu)];
console.log(all.length, all.map((x) => x[0]).join(""));
console.log("ÀB çd".replace(/\p{Ll}/gu, "x"), /\P{L}/u.test("abc"), "naïve café".match(/\w+/g)!.length);
console.log(/[\p{L}--[a-z]]/v.test("a"), /[\p{L}--[a-z]]/v.test("é"), /./v.unicodeSets, /./u.unicode);
