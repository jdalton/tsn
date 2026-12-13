// Tests non-ASCII characters in addresses: those in the path, query, and fragment are encoded as UTF-8 bytes; searchParams returns the decoded original text.
const u = new URL("https://example.com/文档/第 1 章?标题=你好 世界&emoji=😀#小节");
console.log(u.pathname);
console.log(u.search);
console.log(u.hash);
console.log(u.href.length);
console.log(u.searchParams.get("标题"), u.searchParams.get("emoji"));

// UTF-8 of various lengths: 2 bytes, 3 bytes, 4 bytes.
function encodedPath(s: string): string {
  return new URL("http://h/" + s).pathname.slice(1);
}
console.log(encodedPath("é"), encodedPath("ß"), encodedPath("Ж"));
console.log(encodedPath("中"), encodedPath("あ"), encodedPath("€"));
console.log(encodedPath("😀"), encodedPath("𝄞"));
console.log(encodedPath("á"), encodedPath(" "), encodedPath("﻿"));

// Write in via searchParams and read it back; it comes back unchanged.
const words = ["naïve café", "日本語のテキスト", "한국어", "Ελληνικά", "emoji 🎉🎊", "mixed 中 a é 😀"];
const p = new URLSearchParams();
for (let i = 0; i < words.length; i++) p.append("w" + i, words[i]);
const text = p.toString();
console.log(text);
const back = new URLSearchParams(text);
let same = 0;
for (let i = 0; i < words.length; i++) if (back.get("w" + i) === words[i]) same++;
console.log(same, words.length);

// A lone surrogate code unit is treated as the replacement character.
const lone = new URLSearchParams();
lone.append("k", "a\ud800b");
console.log(lone.toString(), lone.get("k") === "a�b");
console.log(new URL("http://h/x\udc00y").pathname);

// Non-ASCII in the username.
console.log(new URL("http://用户:密码@example.com/").href);
