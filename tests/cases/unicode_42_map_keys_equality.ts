// Tests strings as Map / Set keys and equality: non-ASCII strings with the same content (no matter how they were built) are the same key.
const counts = new Map<string, number>();
const text = "苹果 香蕉 苹果 🍎 香蕉 苹果 🍎 café café café";
for (const w of text.split(" ")) counts.set(w, (counts.get(w) ?? 0) + 1);
console.log(counts.size, counts.get("苹果"), counts.get("香蕉"), counts.get("🍎"), counts.get("café"), counts.get("café"), counts.has("梨"));
const built = "苹" + "果";
const sliced = "大苹果树".slice(1, 3);
const fromCodes = String.fromCharCode(0x82f9, 0x679c);
console.log(built === sliced, sliced === fromCodes, counts.get(built), counts.get(sliced), counts.get(fromCodes));
const emoji = "\ud83c" + "\udf4e";
const halves = "🍎".slice(0, 1) + "🍎".slice(1);
console.log(emoji === "🍎", halves === "🍎", counts.get(emoji), counts.get(halves), counts.get(String.fromCodePoint(0x1f34e)));
const seen = new Set<string>();
for (const ch of "mississippi мисиссипи ミシシッピ 密西西比") seen.add(ch);
console.log(seen.size, seen.has("s"), seen.has("с"), seen.has("シ"), seen.has("西"), seen.has("S"));
const lone = new Map<string, string>();
lone.set("\ud83d", "高");
lone.set("\ude00", "低");
lone.set("😀", "对");
console.log(lone.size, lone.get("😀".charAt(0)), lone.get("😀".charAt(1)), lone.get("😀".charAt(0) + "😀".charAt(1)), lone.has("\ud83c"));
const upper = new Map<string, string>();
for (const w of ["straße", "Ελλάδα", "москва", "İzmir"]) upper.set(w.toUpperCase(), w);
console.log(upper.get("STRASSE"), upper.get("ΕΛΛΆΔΑ"), upper.get("МОСКВА"), upper.get("İZMIR"), upper.size);
let eq = 0;
const variants: string[] = ["😀", "😀", String.fromCodePoint(0x1f600), "x😀".slice(1), "😀x".substring(0, 2), [..."😀"][0], "😀".split("").join("")];
for (const a of variants) for (const b of variants) if (a === b && a.length === 2) eq++;
console.log(eq, variants.length);
switch ("中" + "文") {
  case "中文":
    console.log("switch 命中");
    break;
  default:
    console.log("switch 没命中");
}
