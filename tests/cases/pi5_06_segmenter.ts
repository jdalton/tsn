// Intl.Segmenter: graphemes (UAX #29 extended grapheme clusters) and words (isWordLike), several patterns used by pi's tui
const g = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const w = new Intl.Segmenter(undefined, { granularity: "word" });

const samples = [
  "",
  "abc",
  "a\r\nb\n\rc",
  "é ñ",
  "👍🏽 👨‍👩‍👧‍👦 🏳️‍🌈",
  "🇨🇳🇺🇸🇯",
  "中文字符，全角！",
  "한국어 각",
  "각",
  "क्षि",
  "กำ",
  "x‍y",
  "؀١",
  "ä̀b",
  "\ud800x",
];

for (const s of samples) {
  const parts: string[] = [];
  for (const { segment } of g.segment(s)) parts.push(segment);
  console.log(JSON.stringify(s), parts.length, JSON.stringify(parts));
}

const idx: number[] = [];
for (const seg of g.segment("a👍🏽b")) idx.push(seg.index);
console.log(idx.join(","));

const spread = [...g.segment("héllo")];
console.log(spread.length, spread[1]!.segment, spread[1]!.index, spread[1]!.input);

const words = [
  "Hello, world! It's 3.14 and foo_bar-baz.",
  "  multiple   spaces\there ",
  "can't won't e.g. U.S.A. 1,000,000",
  "path/to/file.ts:12 => x+y",
  "emoji 👍🏽 test",
  "über naïve café",
];
for (const s of words) {
  const out: string[] = [];
  for (const seg of w.segment(s)) out.push((seg.isWordLike ? "W:" : "_:") + seg.segment);
  console.log(JSON.stringify(out));
}

const ws = Array.from(w.segment("tool-search query words"), (segment) => (segment.isWordLike ? segment.segment : ""));
console.log(JSON.stringify(ws));

const segs = g.segment("ab👨‍👩‍👧c");
for (const i of [0, 1, 2, 5, 9, 10, 11, -1, 1.7]) {
  const d = segs.containing(i);
  console.log(i, d === undefined ? "undefined" : d.segment + "@" + d.index);
}
const wd = w.segment("foo bar.baz").containing(5);
console.log(wd?.segment, wd?.index, wd?.isWordLike);
console.log(segs.containing()?.segment);
