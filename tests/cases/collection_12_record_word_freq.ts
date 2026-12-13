// Test Record<string, number> as a word-frequency dictionary: initialize with {}, accumulate per word, then iterate by string key.
const text = "the quick brown fox jumps over the lazy dog the fox runs fast and the dog sleeps the end";
const words: string[] = text.split(" ");

const freq: Record<string, number> = {};
for (const word of words) {
  freq[word] = (freq[word] ?? 0) + 1;
}

const keys: string[] = Object.keys(freq);
keys.sort();
console.log("words " + words.length + " distinct " + keys.length);

let counted = 0;
for (const word of keys) {
  const n = freq[word];
  counted += n;
  console.log("word " + word + " " + n);
}
console.log("counted " + counted);

let topWord = "";
let topCount = 0;
for (const word of keys) {
  const n = freq[word];
  if (n > topCount) {
    topCount = n;
    topWord = word;
  }
}
console.log("top " + topWord + " " + topCount);

let longWords = 0;
let longTotal = 0;
for (const word of keys) {
  if (word.length > 3) {
    longWords++;
    longTotal += freq[word];
  }
}
console.log("long distinct " + longWords + " long hits " + longTotal);

freq["the"] = freq["the"] + 10;
console.log("the after bump " + freq["the"] + " total words " + words.length);
console.log("has missing key? " + (freq["zebra"] ?? 0) + " has fox " + (freq["fox"] > 0));
