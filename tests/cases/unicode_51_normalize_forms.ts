// Tests normalize: composition and decomposition under the four normalization forms, Hangul letters, and compatibility characters; lengths and code units match Node.
function units(s: string): string {
  const parts: string[] = [];
  for (let i = 0; i < s.length; i++) parts.push(s.charCodeAt(i).toString(16));
  return parts.join(" ");
}
const pre: string = "é";
const dec = "é";
console.log(pre === dec, pre.normalize() === dec.normalize(), pre.normalize("NFD") === dec, dec.normalize("NFC") === pre, dec.normalize().length, pre.normalize("NFD").length);
console.log(units("Å".normalize("NFD")), units("Å".normalize("NFC")), units("Å".normalize("NFC")), units("ﬁ".normalize("NFKC")), units("ﬁ".normalize("NFC")), units("①２³".normalize("NFKD")));
console.log("한글".normalize("NFD").length, units("한".normalize("NFD")), "한".normalize("NFC") === "한", "가각".normalize("NFD").normalize("NFC") === "가각");
console.log(units("ạ́".normalize()), units("ạ́".normalize()), units("ạ́".normalize("NFD")), units("ạ́".normalize("NFD")), units("q̣̇".normalize("NFC")));
console.log("ｶﾞ".normalize("NFKC"), "ｶﾞ".normalize("NFKC").length, "㍿".normalize("NFKC"), "㌔".normalize("NFKD"), "…".normalize("NFKC"), "ℌ℃№".normalize("NFKC"), "ẛ̣".normalize("NFKC"));
console.log("ascii only".normalize("NFKD") === "ascii only", "".normalize().length, "中文".normalize("NFD") === "中文", "😀".normalize("NFKC") === "😀", "😀".normalize("NFD").length);
console.log(units("\ud83d".normalize()), units("a\ud83dé".normalize()), units("é\ude00".normalize("NFKD")), "\ud83d".normalize().length);
console.log("Ω".normalize() === "Ω", units("Ω".normalize()), units("Ω".normalize("NFD")), units("K".normalize("NFC")), units("ǆ".normalize("NFKD")), units("ΐ".normalize("NFD")));
const forms: string[] = ["NFC", "NFD", "NFKC", "NFKD"];
const samples: string[] = ["Tiếng Việt", "ñandú", "Ελλάδα", "ﬃ⁵", "ＡＢＣ１２３", "が", "が", "ḍ̇", "ḍ̇", "Ç̧"];
for (const s of samples) {
  let row = s.length + ":";
  for (const f of forms) {
    const r = s.normalize(f);
    row += " " + f + "=" + r.length + (r === s ? "同" : "异");
  }
  console.log(row);
}
function key(s: string): string {
  return s.normalize("NFKC").toLowerCase();
}
console.log(key("Ｃａｆｅ́") === key("café"), key("ﬁancé") === key("FIANCÉ".toLowerCase()), key("Å") === key("Å"), key("ｶﾞ") === key("ガ"));
