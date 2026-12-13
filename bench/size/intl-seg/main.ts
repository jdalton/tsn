// Intl.Segmenter by word over mixed scripts (size reference: needs the segmentation dictionaries).
const w = new Intl.Segmenter(undefined, { granularity: "word" });
const g = new Intl.Segmenter();
for (const s of ["The quick brown fox", "中文分词测试，我们今天去公园", "ภาษาไทยเป็นภาษาที่ยาก", "日本語の文章を分割します"]) {
  const out: string[] = [];
  for (const seg of w.segment(s)) out.push((seg.isWordLike ? "" : "_") + seg.segment);
  console.log(out.join("|"), [...g.segment(s)].length);
}
