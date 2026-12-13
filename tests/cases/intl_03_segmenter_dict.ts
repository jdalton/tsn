// Intl.Segmenter word-segmentation of text that needs dictionary lookup (Chinese, Japanese, mixed) and emoji graphemes: compared byte-by-byte with Node 24 (ICU 78)
const w = new Intl.Segmenter(undefined, { granularity: "word" });
const g = new Intl.Segmenter(undefined, { granularity: "grapheme" });

function words(s: string): string {
  const out: string[] = [];
  for (const seg of w.segment(s)) out.push((seg.isWordLike ? "" : "_") + seg.segment + "@" + seg.index);
  return out.join("|");
}

const samples = [
  "我们今天去北京大学看樱花，然后吃了一顿火锅。",
  "中华人民共和国成立于一九四九年十月一日。",
  "研究生命起源是一个很有意思的课题",
  "他说：“这个程序的性能比原来提高了百分之三十。”",
  "繁體中文的分詞測試：資訊科技與電腦軟體開發",
  "今日はいい天気ですね。東京タワーに行きましょう！",
  "私の名前は田中です。よろしくお願いします。",
  "カタカナのコンピューターとプログラミング言語",
  "ひらがなだけのぶんしょうもきってみます",
  "我用TypeScript写了一个compiler，叫tsn（v0.1）。",
  "Node.js 24 支持 Intl.Segmenter 吗？支持！",
  "混排：Hello世界123abc测试test。",
  "2024年3月15日下午3点30分",
  "한국어 문장도 잘 나뉘나요? 네.",
  "emoji 😀🎉 中文 👨‍👩‍👧 日本語",
  "　全角空格　和\t制表符\n换行",
  "",
  "一",
  "〇〇七",
];
for (const s of samples) console.log(words(s));

const emoji = ["👨‍👩‍👧‍👦", "🏳️‍🌈", "🇯🇵🇨🇳", "👍🏻👍🏿", "❤️‍🔥", "🧑🏽‍💻", "é̂", "क्षि", "நி", "각", "\r\n", "🫠🪿"];
for (const s of emoji) {
  const parts: string[] = [];
  for (const seg of g.segment(s + "x" + s)) parts.push(seg.segment + "@" + seg.index);
  console.log(JSON.stringify(parts));
}

// containing and Array.from
const segs = w.segment("东京大学的学生");
console.log(JSON.stringify(segs.containing(3)), JSON.stringify(segs.containing(100)));
console.log(Array.from(w.segment("北京欢迎你"), (s) => s.segment).join("/"));
