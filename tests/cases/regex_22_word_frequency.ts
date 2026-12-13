// Test match with Map: count word frequencies in a text and take the most frequent words.
const text = `It was the best of times, it was the worst of times, it was the age of wisdom,
it was the age of foolishness, it was the epoch of belief, it was the epoch of incredulity,
it was the season of Light, it was the season of Darkness.`;

const freq = new Map<string, number>();
const words = text.toLowerCase().match(/[a-z']+/g) ?? [];
for (const w of words) {
  freq.set(w, (freq.get(w) ?? 0) + 1);
}
console.log(words.length, freq.size);

const keys = [...freq.keys()];
keys.sort((a, b) => {
  const d = (freq.get(b) ?? 0) - (freq.get(a) ?? 0);
  if (d !== 0) return d;
  return a < b ? -1 : a > b ? 1 : 0;
});
for (const k of keys.slice(0, 6)) {
  console.log(k, freq.get(k));
}

const sentences = text.split(/[.!?]\s*/).filter((s) => s.length > 0);
const clauses = text.split(/,\s*/);
console.log(sentences.length, clauses.length);
console.log(clauses.map((c) => (c.match(/\S+/g) ?? []).length).join(" "));
const capitals = text.match(/\b[A-Z][a-z]+/g);
console.log(capitals ? capitals.join(",") : "");
const lengths = new Map<number, number>();
for (const w of words) {
  lengths.set(w.length, (lengths.get(w.length) ?? 0) + 1);
}
console.log([...lengths.keys()].sort((a, b) => a - b).map((k) => `${k}:${lengths.get(k)}`).join(" "));
