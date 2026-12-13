// Test createHash hashing non-ASCII strings over their UTF-8 bytes: Chinese, emoji, letters with diacritics, lone surrogate code units.
import { createHash } from "node:crypto";
const inputs: string[] = ["hello", "你好，世界", "😀🎉", "crème brûlée", "a中😀é", "", "\uD83Dx", "日本語のテキスト".repeat(20)];
for (const s of inputs) {
  console.log(s.length, createHash("sha256").update(s).digest("hex"));
  console.log(createHash("md5").update(s).digest("hex"), createHash("sha1").update(s).digest("base64"));
}
const h = createHash("sha256");
h.update("分段：");
h.update("第一段😀");
h.update("，second part");
console.log(h.digest("hex"));
