// Tests a lexer that scans mixed text by index: when s[i] reaches the end and gives undefined the loop ends naturally; positions are all in code units.
function isDigit(ch: string): boolean {
  return ch >= "0" && ch <= "9";
}
function isHan(ch: string): boolean {
  return ch >= "一" && ch <= "鿿";
}
function isLetter(ch: string): boolean {
  return (ch >= "a" && ch <= "z") || (ch >= "A" && ch <= "Z") || (ch >= "À" && ch <= "ɏ");
}
function tokenize(src: string): string[] {
  const out: string[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch === " " || ch === "　" || ch === "\n") {
      i++;
    } else if (isDigit(ch)) {
      let j = i;
      while (j < src.length && (isDigit(src[j]) || src[j] === ".")) j++;
      out.push("数:" + src.slice(i, j));
      i = j;
    } else if (isHan(ch)) {
      let j = i;
      while (j < src.length && isHan(src[j])) j++;
      out.push("汉:" + src.slice(i, j));
      i = j;
    } else if (isLetter(ch)) {
      let j = i;
      while (j < src.length && isLetter(src[j])) j++;
      out.push("词:" + src.slice(i, j));
      i = j;
    } else if (src.charCodeAt(i) >= 0xd800 && src.charCodeAt(i) <= 0xdbff) {
      out.push("图:" + src.slice(i, i + 2));
      i += 2;
    } else {
      out.push("符:" + ch);
      i++;
    }
  }
  return out;
}
const src = "订单 A100 金额 128.50 元，客户 Zoë（VIP）🎉🎉 备注：très bien！";
const toks = tokenize(src);
console.log(toks.length, src.length);
console.log(toks.join(" "));
let peeks = 0;
let pos = 0;
while (src[pos] !== undefined) {
  if (src[pos] === "（" && src[pos + 4] === "）") peeks++;
  pos++;
}
console.log(pos, peeks, src[pos] === undefined, src[pos - 1]);
function matchParen(s: string): number {
  let depth = 0;
  let max = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "（" || c === "「" || c === "(") depth++;
    else if (c === "）" || c === "」" || c === ")") depth--;
    if (depth > max) max = depth;
  }
  return depth === 0 ? max : -1;
}
console.log(matchParen("（「引用」和(nested)）"), matchParen("（没关上"), matchParen("😀（😀）😀"), matchParen(""));
let lastWord = "";
let k = src.length - 1;
while (k >= 0 && src[k] !== " ") {
  lastWord = src[k] + lastWord;
  k--;
}
console.log(lastWord, lastWord.length, k);
