// Tests multilingual text statistics: count by line, by word, and by character type, find the longest line and the most common character; positions and lengths are in code units.
const doc = [
  "春眠不觉晓，处处闻啼鸟。",
  "The quick brown fox — «zorro» — jumps.",
  "Привет, мир! Как дела?",
  "🎉 新年快乐 🎉 Bonne année 🎉",
  "",
  "ありがとう、また明日ね。",
].join("\n");
const lines = doc.split("\n");
console.log(doc.length, lines.length);
let longest = "";
let blank = 0;
for (const line of lines) {
  if (line.length > longest.length) longest = line;
  if (line.trim().length === 0) blank++;
  console.log(line.length, [...line].length, line.slice(0, 4), line.slice(-3));
}
console.log(longest, blank);
const freq = new Map<string, number>();
for (const ch of doc) {
  if (ch === " " || ch === "\n") continue;
  freq.set(ch, (freq.get(ch) ?? 0) + 1);
}
let top = "";
let topN = 0;
for (const [ch, n] of freq) {
  if (n > topN || (n === topN && ch < top)) {
    top = ch;
    topN = n;
  }
}
console.log(freq.size, top, topN, freq.get("🎉"), freq.get("。"), freq.get("о"), freq.get("o"));
let han = 0;
let kana = 0;
let latin = 0;
let cyr = 0;
let other = 0;
for (let i = 0; i < doc.length; i++) {
  const c = doc.charCodeAt(i);
  if (c >= 0x4e00 && c <= 0x9fff) han++;
  else if (c >= 0x3040 && c <= 0x30ff) kana++;
  else if ((c >= 0x41 && c <= 0x5a) || (c >= 0x61 && c <= 0x7a) || (c >= 0xc0 && c <= 0x24f)) latin++;
  else if (c >= 0x400 && c <= 0x4ff) cyr++;
  else other++;
}
console.log(han, kana, latin, cyr, other, han + kana + latin + cyr + other === doc.length);
const words = doc.split("\n").join(" ").split(" ");
let wordCount = 0;
let caps = 0;
for (const w of words) {
  if (w.length === 0) continue;
  wordCount++;
  const first = w.charAt(0);
  if (first !== first.toLowerCase()) caps++;
}
console.log(wordCount, caps);
const lineStarts: number[] = [0];
for (let i = 0; i < doc.length; i++) if (doc.charCodeAt(i) === 10) lineStarts.push(i + 1);
console.log(lineStarts.join(","), doc.slice(lineStarts[3], lineStarts[4] - 1) === lines[3], doc.indexOf("🎉", lineStarts[3] + 1) - lineStarts[3]);
