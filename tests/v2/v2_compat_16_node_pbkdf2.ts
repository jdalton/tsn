export {};
// node-forge's pkcs5.pbkdf2 calls crypto.pbkdf2Sync when it exists (and treats the password's characters differently in its
// own JavaScript path): crypto.pbkdf2Sync / pbkdf2.
import * as crypto from "node:crypto";
import cryptoDefault from "node:crypto";
console.log(crypto.pbkdf2Sync("password", "salt", 1, 20, "sha1").toString("hex"));
console.log(crypto.pbkdf2Sync("password", "salt", 2, 20, "sha1").toString("hex"));
console.log(crypto.pbkdf2Sync("password", "salt", 4096, 32, "sha256").toString("hex"));
console.log(crypto.pbkdf2Sync(Buffer.from("pass\0word"), new Uint8Array([1, 2, 3, 4]), 7, 100, "sha512").toString("base64"));
console.log(crypto.pbkdf2Sync("é中", "sa\0lt", 3, 8, "md5").toString("hex"), crypto.pbkdf2Sync("x".repeat(200), "s", 3, 40, "sha384").toString("hex"), crypto.pbkdf2Sync("", "", 1, 5, "sha224").toString("hex"));
console.log(crypto.pbkdf2Sync.length, crypto.pbkdf2.length, typeof cryptoDefault.pbkdf2Sync, cryptoDefault.pbkdf2Sync === crypto.pbkdf2Sync);
for (const bad of [() => crypto.pbkdf2Sync("p", "s", 0, 8, "sha1"), () => crypto.pbkdf2Sync("p", "s", 1, -1, "sha1"), () => crypto.pbkdf2Sync("p", "s", 1, 8, "nope"), () => crypto.pbkdf2Sync("p", "s", "1" as any, 8, "sha1"), () => crypto.pbkdf2Sync(5 as any, "s", 1, 8, "sha1")]) {
  try { bad(); console.log("no error"); } catch (e: any) { console.log(e.name, e.code); }
}
crypto.pbkdf2("password", "salt", 10, 16, "sha256", (err, key) => console.log("async", err, key.toString("hex")));
console.log("sync done");
