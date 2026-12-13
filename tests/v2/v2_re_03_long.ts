export {};
// tsn-regex-c16
// long subjects: loops whose iterations are kept on the matcher's stack, giving back, catastrophic backtracking (src/regex_c.rs)
const long = "ab".repeat(100000);
const wide = "aĀ".repeat(5000);
console.log(/(a|b)*c/.exec(long.slice(0, 3000)), /(a|b)*$/.exec(long)?.[1], /(?:a|b)*?b$/.exec(long)?.index, /((a)|b)+/.exec(long)?.length);
console.log(/(a|Ā)*$/.exec(wide)?.[1], /(?:aĀ)+?$/.exec(wide)?.index, /^(?:\w|Ā)*$/.test(wide), /^[^b]*$/.test(wide));
console.log(/(?:a+)+b/.test("a".repeat(20)), /(a*)*b/.exec("a".repeat(18) + "b")?.[1].length, /(x+x+)+y/.test("x".repeat(16)));
console.log(long.replace(/(ab){3}/g, "X").length, long.split(/b(?=a)/).length, (long.match(/a(?!b)/g) || []).length);
const words = "the quick brown fox jumps over the lazy dog ".repeat(2000);
console.log(words.replace(/\b(\w)(\w*)\b/g, (_, a: string, b: string) => a.toUpperCase() + b).slice(0, 60), (words.match(/\bo\w+/g) || []).length);
console.log(/(\w+)\s+\1/.exec(words)?.index, /(?<=fox )j\w+/.exec(words)?.[0], /^(?:\w+ ){8}/.exec(words)?.[0]);
// a RegExp made from constants gets the matcher of its pattern too
const dyn = new RegExp("(\\d+)-(\\d+)", "g"), dyn2 = new RegExp("^[a-f0-9]{8}$");
console.log("x 12-34 5-6".replace(dyn, "$2:$1"), dyn2.test("deadbeef"), dyn2.test("deadbeefx"), "a1-2".split(new RegExp("(-)")));
