// Tests replace / replaceAll with a string pattern: non-ASCII patterns and replacement strings, $ tokens, and empty patterns insert by code unit.
function units(s: string): string {
  const parts: string[] = [];
  for (let i = 0; i < s.length; i++) parts.push(s.charCodeAt(i).toString(16));
  return parts.join(" ");
}
const s = "红茶、绿茶、奶茶🧋、茶";
console.log(s.replace("茶", "咖啡"), s.replaceAll("茶", "咖啡"), s.replaceAll("、", " / "), s.replace("🧋", ""), s.replaceAll("没有", "x") === s);
console.log(s.replace("茶", "[$&]"), s.replace("绿茶", "<$`>"), s.replace("绿茶", "<$'>"), s.replace("茶", "$$"), s.replace("茶", "$1$<n>$"), s.replaceAll("茶", "$&$&"));
console.log("abc".replace("", "·"), "abc".replaceAll("", "·"), "中文".replaceAll("", "|"), "".replace("", "空"), "".replaceAll("", "空"), "".replaceAll("x", "y") === "");
console.log(units("😀".replaceAll("", "-")), "a😀".replaceAll("", ".").length, units("😀".replace("\ud83d", "x")), units("😀".replace("\ude00", "y")), units("😀😀".replaceAll("\ude00\ud83d", "|")));
console.log("x".replace("x", "😀").length, "aXbXc".replaceAll("X", "\ud83d").length, units("\ud83dX\ude00".replace("X", "")), "\ud83dX\ude00".replace("X", "") === "😀");
console.log("ñandú ñoño".replaceAll("ñ", "ny"), "ǅ".replace("ǅ", "Dž"), "é".replace("e", "E"), "é".replace("e", "E"), "naïve".replace("ï", "i"));
const tpl = "你好，{name}！欢迎来到{city}，{name}。";
console.log(tpl.replaceAll("{name}", "小林🌸").replace("{city}", "京都"), tpl.replaceAll("{name}", "$&").length === tpl.length, tpl.replace("{city}", "$'").length);
let chain = "一二三四五";
const pairs: string[][] = [["一", "1"], ["二", "２"], ["三", "③"], ["四", "🀊"], ["五", "V"]];
for (const p of pairs) chain = chain.replace(p[0], p[1]);
console.log(chain, chain.length, units(chain));
console.log("aaa".replaceAll("aa", "b"), "ааа".replaceAll("аа", "б"), "😀😀😀".replaceAll("😀😀", "x"), "abab".replace("b", "$`"), "abab".replaceAll("b", "$'"));
