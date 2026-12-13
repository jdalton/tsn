import { sha256, sha512, sha224 } from "@noble/hashes/sha2";
import { sha1, md5, ripemd160 } from "@noble/hashes/legacy";
import { hmac } from "@noble/hashes/hmac";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils";

const inputs = ["", "abc", "hello world", "日本語のテキスト 🎉", "a".repeat(1000)];
for (const s of inputs) {
  const b = utf8ToBytes(s);
  console.log(s.length, bytesToHex(sha256(b)), bytesToHex(sha1(b)), bytesToHex(md5(b)));
  console.log(bytesToHex(sha512(b)).slice(0, 32), bytesToHex(sha224(b)).slice(0, 16), bytesToHex(ripemd160(b)));
}
const h = sha256.create();
h.update(utf8ToBytes("part1"));
h.update(utf8ToBytes("part2"));
console.log("stream", bytesToHex(h.digest()));
console.log("hmac", bytesToHex(hmac(sha256, utf8ToBytes("key"), utf8ToBytes("message"))));
