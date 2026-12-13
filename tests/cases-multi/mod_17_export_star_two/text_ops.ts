// Text processing module: provides truncation, reversal, vowel counting and acronym, for the text barrel to re-export wholesale.
console.log("[text_ops] 顶层副作用：文本函数已注册");

export function truncate(text: string, width: number): string {
  if (text.length <= width) return text;
  return text.slice(0, width) + "...";
}

export function reverseText(text: string): string {
  return text.split("").reverse().join("");
}

export function countVowels(text: string): number {
  const vowels = "aeiou";
  let count = 0;
  for (const ch of text.toLowerCase()) {
    if (vowels.includes(ch)) count += 1;
  }
  return count;
}

export function initialism(text: string): string {
  const words = text.split(" ");
  let out = "";
  for (const word of words) {
    if (word.length > 0) out += word.charAt(0).toUpperCase();
  }
  return out;
}
