export {};
// util.inspect's grouped arrays pad by display width (Node's getStringWidth: East Asian wide, zero-width marks, emoji)
console.log(["日本", "中文字", "한국어", "a", "bb", "ccc", "dddd", "東京都", "x", "yy", "zzz", "大阪"]);
console.log(["é", "ño", "café", "naïve", "über", "ok", "x", "ÅÅ", "q", "rr", "sss", "t"]);
console.log(["😀", "🎉🎉", "👍🏽", "❤️", "a", "bb", "ccc", "★", "→", "x", "yy", "zzz"]);
console.log(["ｆｕｌｌ", "ﾊﾝｶｸ", "​zw", "tab", "a", "b", "c", "d", "e", "f", "g", "h"]);
console.log(Array.from({ length: 30 }, (_, i) => "字".repeat(i % 4) + i));
