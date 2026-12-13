export {};
// Intl.Segmenter: graphemes and words (UAX #29 + ICU's rules; CJK / Thai through the dictionaries), containing, iteration
const g = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const w = new Intl.Segmenter("en", { granularity: "word" });
for (const s of ["", "abc", "éa", "👍🏽x", "👨‍👩‍👧‍👦!", "🇯🇵🇺🇸🇫", "한국어", "\r\n\n", "a‍b", "क्षि", "\ud800x"]) {
  console.log(JSON.stringify(s), [...g.segment(s)].map((x) => x.segment + "@" + x.index).join(" "));
}
for (const s of ["Hello, world! It's 3.14 o'clock_now.", "tool-search query words", "我们今天去北京大学", "日本語のテキストです", "สวัสดีครับ ไปไหน", "e-mail a.b@c.d 1,000.5", "😀 hi"]) {
  console.log([...w.segment(s)].map((x) => (x.isWordLike ? "W:" : "_:") + x.segment).join("|"));
}
const segs = g.segment("ab👨‍👩‍👧c");
console.log(JSON.stringify(segs.containing(3)), JSON.stringify(segs.containing(-1)), JSON.stringify(segs.containing(99)), JSON.stringify(segs.containing()));
console.log(JSON.stringify(w.segment("foo bar.baz").containing(5)));
console.log(Array.from(w.segment("a b"), (s) => s.segment).join(","), JSON.stringify(w.resolvedOptions()), JSON.stringify(new Intl.Segmenter().resolvedOptions()));
const it = g.segment("xy")[Symbol.iterator]();
console.log(Object.prototype.toString.call(it), JSON.stringify(it.next()), Object.prototype.toString.call(g));
try { new Intl.Segmenter(undefined, { granularity: "letters" as any }); } catch (e) { console.log((e as Error).name, (e as Error).message); }
