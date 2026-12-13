// Tests combining characters: precomposed é and e plus a combining accent are two different strings with different lengths; combining marks can stack many layers deep.
const pre: string = "é";
const dec = "é";
console.log(pre.length, dec.length, pre === dec, pre < dec, dec < pre, pre.charCodeAt(0), dec.charCodeAt(0), dec.charCodeAt(1));
const cafe1: string = "café";
const cafe2: string = "cafe\u0301";
console.log(cafe1 === cafe2, cafe1.length, cafe2.length, cafe2.slice(0, 4), cafe2.slice(4).length, cafe2.indexOf("\u0301"));
const viet = "Tiếng Việt";
console.log(viet, viet.length, [...viet].length, viet.toUpperCase(), viet.toUpperCase().length, viet.indexOf("ng"), viet.split(" ")[1].length);
const stacked = "à́̂̃̄";
console.log(stacked, stacked.length, stacked.slice(0, 3).length, stacked.charAt(0), stacked.at(-1) === "̄", stacked.toUpperCase().length);
const hangul: string = "\u1112\u1161\u11ab";
const han: string = "한";
console.log(hangul, hangul.length, han.length, hangul === han, hangul.charCodeAt(1).toString(16));
const deva = "नमस्ते";
console.log(deva, deva.length, [...deva].length, deva.slice(0, 2), deva.indexOf("्"), deva.split("").length);
const thai = "ภาษาไทย";
const arabic = "العَرَبِيَّة";
console.log(thai.length, arabic.length, [...arabic].length, arabic.indexOf("َ"), arabic.lastIndexOf("َ"), thai.slice(2, 4));
let marks = 0;
let bases = 0;
for (const ch of "éäôñ plain") {
  const c = ch.charCodeAt(0);
  if (c >= 0x300 && c <= 0x36f) marks++;
  else bases++;
}
console.log(marks, bases);
console.log(("e" + "́").length, "́".length, " ́ ".trim().length, "ö".padStart(4, "ü").length, "x́".repeat(3).length);
console.log("ά".toUpperCase(), "ά".toUpperCase(), "ά".toUpperCase().length, "É".toLowerCase() === "é", "É".toLowerCase() === "é");
