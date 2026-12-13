// Tests Latin text with diacritics: table-based replacement to strip diacritics, capitalize first letters, count by word, operating by code unit position.
const from = "àáâãäåçèéêëìíîïñòóôõöùúûüýÿ";
const to = "aaaaaaceeeeiiiinooooouuuuyy";
function fold(s: string): string {
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const ch = s.charAt(i);
    const k = from.indexOf(ch.toLowerCase());
    if (k < 0) out += ch;
    else out += ch === ch.toLowerCase() ? to.charAt(k) : to.charAt(k).toUpperCase();
  }
  return out;
}
console.log(from.length, to.length);
console.log(fold("Crème Brûlée à la Française, s'il vous plaît"), fold("ÅNGSTRÖM Ñandú Çà"), fold("déjà vu — naïveté"));
function title(s: string): string {
  const words = s.split(" ");
  const out: string[] = [];
  for (const w of words) out.push(w.length === 0 ? w : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
  return out.join(" ");
}
console.log(title("éCOLE normale SUPÉRIEURE"), title("ærø ØRE ånd"), title("ßtraße übel ÖL"), title("ǆemal ǌegoš"));
const de = "Fünf süße Äpfel für Öl & Maß";
const words = de.split(" ");
let longest = "";
let umlauts = 0;
for (const w of words) {
  if (w.length > longest.length) longest = w;
  for (let i = 0; i < w.length; i++) if ("äöüÄÖÜß".includes(w[i])) umlauts++;
}
console.log(words.length, longest, longest.length, umlauts, de.toUpperCase(), de.toLowerCase(), de.toUpperCase().length - de.length);
const pl = "Zażółć gęślą jaźń";
console.log(pl.length, pl.toUpperCase(), pl.indexOf("ó"), pl.lastIndexOf("ź"), pl.slice(2, 6), pl.split("ż").length, pl.replace("ę", "e"));
const tr = "IĞDIR ığdır İzmir";
console.log(tr.toLowerCase(), tr.toUpperCase(), tr.toLowerCase().length, tr.toUpperCase().length, tr.length);
const sorted = ["zèbre", "Zoé", "apple", "Étoile", "étoile", "ètre", "eau", "École"].sort();
console.log(sorted.join(" "));
console.log("ﬁn ﬂor oﬃce".length, "ﬁn ﬂor oﬃce".toUpperCase(), "ﬁn ﬂor oﬃce".toUpperCase().length, "Œuvre œil".toUpperCase(), "ŒUVRE".toLowerCase());
