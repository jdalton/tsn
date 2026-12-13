// Tests charAt: get characters one by one from Chinese and kana; out-of-bounds, negative, fractional, and NaN indices.
const title = "静夜思：床前明月光";
let out = "";
for (let i = 0; i < title.length; i++) {
  out += "[" + title.charAt(i) + "]";
}
console.log(out);
console.log(title.charAt(0), title.charAt(3), title.charAt(title.length - 1));
console.log(title.charAt(-1) === "", title.charAt(title.length) === "", title.charAt(100) === "");
console.log(title.charAt(1.9), title.charAt(NaN), title.charAt(-0.5), title.charAt(0.99));
const kana = "ひらがなとカタカナ";
let rev = "";
for (let i = kana.length - 1; i >= 0; i--) rev += kana.charAt(i);
console.log(rev, rev.length);
const mixed = "a中b文c";
console.log(mixed.charAt(1), mixed.charAt(2), mixed.charAt(3), mixed.charAt(4), mixed.charAt(5) === "");
const emoji = "x😀y";
console.log(emoji.charAt(0), emoji.charAt(3), emoji.charAt(1).length, emoji.charAt(2).length);
console.log(emoji.charAt(1) + emoji.charAt(2) === "😀", emoji.charAt(1) === "\uD83D", emoji.charAt(2) === "\uDE00");
