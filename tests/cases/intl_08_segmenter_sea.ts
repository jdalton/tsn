// Intl.Segmenter word-segmentation of Thai, Lao, Khmer, and Burmese (ICU4C's four dictionary engines): compared byte-by-byte with Node 24
const w = new Intl.Segmenter(undefined, { granularity: "word" });
function words(s: string): string {
  const out: string[] = [];
  for (const seg of w.segment(s)) out.push((seg.isWordLike ? "" : "_") + seg.segment + "@" + seg.index);
  return out.join("|");
}
const samples = [
  "ภาษาไทยเป็นภาษาที่ยากมากสำหรับคนต่างชาติ",
  "สวัสดีครับ ผมชื่อสมชาย ยินดีที่ได้รู้จัก",
  "กรุงเทพมหานคร อมรรัตนโกสินทร์ มหินทรายุธยา ฯลฯ",
  "เด็กๆ เล่นกันอยู่ในสนาม ไปๆ มาๆ",
  "ประเทศไทยมีประชากรประมาณ 70 ล้านคน",
  "ภาษาThaiผสมEnglish123",
  "ก",
  "กขคง",
  "กขคงจ",
  "ສະບາຍດີປະເທດລາວ",
  "ພາສາລາວເປັນພາສາທີ່ສວຍງາມ",
  "ភាសាខ្មែរគឺជាភាសាផ្លូវការ",
  "ខ្ញុំស្រលាញ់ប្រទេសកម្ពុជា",
  "မြန်မာဘာသာစကား",
  "မင်္ဂလာပါ ကျွန်တော်နာမည်",
  "ไทย ລາວ ខ្មែរ မြန်မာ 中文 にほんご",
];
for (const s of samples) console.log(words(s));
