// String search and slicing: in a repeatedly duplicated text, use indexOf to find all occurrences of several keywords one by one,
// and slice out a small piece at each hit for a character-code hash. What is measured is the indexOf scan and slice allocation paths.
const base = "the quick brown fox jumps over the lazy dog and then naps ";
const text = base.repeat(20000);
const len = text.length;

const needles: string[] = ["the", "quick", "brown", "fox", "jumps", "over", "lazy", "dog", "naps", "and", "hen", "ox"];

let hits = 0;
let hash = 0;
for (let round = 0; round < 30; round++) {
  for (let n = 0; n < needles.length; n++) {
    const nd = needles[n];
    let pos = 0;
    while (true) {
      const k = text.indexOf(nd, pos);
      if (k < 0) break;
      hits++;
      const frag = text.slice(k, k + 12);
      hash = (hash + frag.charCodeAt(0) * 31 + frag.length + frag.charCodeAt(frag.length - 1)) % 1000000007;
      pos = k + nd.length;
    }
  }
}

// Then one each of: startsWith / lastIndexOf / split / toUpperCase / replace
const starts = text.startsWith("the") ? 1 : 0;
const lastFox = text.lastIndexOf("fox");
const words = base.split(" ");
const upper = needles[1].toUpperCase();
const replaced = text.slice(0, 2000).replace("the", "THE");
console.log("strfind", hits, hash, len, starts, lastFox, words.length, upper, replaced.length, replaced.charCodeAt(0));
