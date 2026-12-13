// The several forms of createHash's update: feed all at once, feed in many pieces, and update with the "utf8" encoding.
// Multi-byte characters split between two updates (split by characters, not bytes) must yield the same result as feeding all at once.
import { createHash, randomBytes } from "node:crypto";

function hashAll(algo: string, text: string): string {
  return createHash(algo).update(text).digest("hex");
}

// update with an encoding (like `createHash("sha256").update(`${body}:${token}`, "utf8")` in pi)
const a = createHash("sha256").update("abc", "utf8").digest("hex");
const b = createHash("sha256").update("abc", "utf8").digest("hex");
console.log("带编码 " + a, b === a, a === hashAll("sha256", "abc"));

// Feed in many pieces (one character at a time, including multi-byte characters and surrogate pairs)
const text = "分组：甲=1，乙=2，😀=3";
for (const algo of ["sha256", "sha1", "md5"]) {
  const once = hashAll(algo, text);
  const h = createHash(algo);
  for (const ch of text) h.update(ch);
  console.log(algo + " 逐字符 " + String(h.digest("hex") === once) + " " + once);
}

// An empty update does not change the result
const h2 = createHash("sha256");
h2.update("");
h2.update("abc");
h2.update("");
console.log("混空串 " + String(h2.digest("hex") === hashAll("sha256", "abc")));

// Long input: more than one block (64 bytes), exactly one block, one byte short of a block
const filler: string[] = [];
for (let i = 0; i < 200; i++) filler.push("x");
const long = filler.join("");
for (const n of [55, 56, 63, 64, 65, 119, 120, 200]) {
  const part = long.slice(0, n);
  console.log("长度 " + String(n) + " " + hashAll("sha256", part) + " " + hashAll("md5", part));
}

// Same content, different algorithms: both base64 and hex outputs must match the hex output
const payload = "line1\nline2\n末尾：😀\n";
for (const algo of ["sha256", "sha1", "md5"]) {
  const hex = createHash(algo).update(payload).digest("hex");
  const b64 = createHash(algo).update(payload).digest("base64");
  const back = Buffer.from(b64, "base64").toString("hex");
  console.log(algo + " base64 和 hex 一致 " + String(back === hex) + " 长度 " + String(hex.length));
}

// Computing the same content independently twice: same result (no leftover state)
console.log("两次一样 " + String(hashAll("sha256", "same") === hashAll("sha256", "same")));
console.log("不同内容不同 " + String(hashAll("md5", "same") !== hashAll("md5", "same ")));

// Random bytes: correct length, hex is twice as long, and randomness (two calls differ)
for (const n of [0, 1, 8, 16, 64]) {
  const buf = randomBytes(n);
  console.log("随机 " + String(n) + " " + String(buf.length) + " " + String(buf.toString("hex").length));
}
const r1 = randomBytes(16).toString("hex");
const r2 = randomBytes(16).toString("hex");
console.log("两次不同 " + String(r1 !== r2) + " 长度 " + String(r1.length));
