import nodeCrypto from "node:crypto";
console.log("same", crypto === nodeCrypto.webcrypto, crypto.subtle === nodeCrypto.subtle);
const u = new Uint8Array(16);
crypto.getRandomValues(u);
console.log("uuid", crypto.randomUUID().length, u.length);
const hex = (ab: ArrayBuffer) => Array.from(new Uint8Array(ab)).map((b) => b.toString(16).padStart(2, "0")).join("");
async function main() {
  const data = new TextEncoder().encode("hello");
  console.log("sha256", hex(await crypto.subtle.digest("SHA-256", data)));
  console.log("sha1", hex(await crypto.subtle.digest({ name: "sha-1" }, data.buffer)));
  console.log("sha512 len", (await crypto.subtle.digest("SHA-512", new DataView(data.buffer))).byteLength);
  try { await crypto.subtle.digest("MD5", data); } catch (e: any) { console.log("md5", e.name, e.message); }
  try { await crypto.subtle.digest("SHA-256", "x" as any); } catch (e: any) { console.log("str", e.name, e.code); }
  console.log("importKey", typeof crypto.subtle.importKey, typeof crypto.subtle.sign);
  console.log(Object.prototype.toString.call(crypto), Object.prototype.toString.call(crypto.subtle));
}
main();
const d = Object.getOwnPropertyDescriptor(globalThis, "crypto")!;
console.log("desc", typeof d.get, typeof d.set, d.enumerable, d.configurable);
