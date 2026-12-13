// Test s.match (with g): count the occurrences of words, digits, and each vowel in a passage.
const para = "The quick brown fox jumps over 13 lazy dogs; 7 of the dogs sleep, the other 6 bark at 42 foxes.";

const words = para.match(/[A-Za-z]+/g);
const numbers = para.match(/\d+/g);
console.log("words", words ? words.length : 0);
console.log("numbers", numbers ? numbers.join("+") : "");

let total = 0;
for (const n of numbers ?? []) {
  total += Number(n);
}
console.log("total", total);

const vowels: string[] = ["a", "e", "i", "o", "u"];
for (const v of vowels) {
  const hits = para.match(new RegExp(v, "gi"));
  console.log(v, hits === null ? 0 : hits.length);
}

const the = para.match(/\bthe\b/gi) ?? [];
console.log(the.length, the.join("/"));
console.log((para.match(/zebra/g) || []).length);
console.log(para.match(/zebra/g) === null);

const longest = (para.match(/[a-z]+/gi) ?? []).reduce((best, w) => (w.length > best.length ? w : best), "");
console.log("longest", longest);
