// node:crypto's createHmac / Hmac, timingSafeEqual and randomInt.
// HMAC is H((K ^ opad) || H((K ^ ipad) || msg)) with the key padded to the digest's block size (64 bytes for md5/sha1/sha224/
// sha256, 128 for sha384/sha512), a longer key replaced by its own digest. Algorithm names follow OpenSSL: aliases such as
// sha-256 / sha2-256 / RSA-SHA256 are sha256, and an unknown name gets Node's own error for the function (createHash: "Digest
// method not supported"; createHmac: a TypeError with code ERR_CRYPTO_INVALID_DIGEST).
// randomInt only prints what is deterministic about it: the range, the type and the error messages. Passing an argument of
// another type (randomInt("5")) is a compile-time type error here rather than Node's runtime ERR_INVALID_ARG_TYPE: the
// parameter is declared number, so the compiler converts a dynamic value before the call (see docs/REPORT-nodeapi2.md).
import { createHash, createHmac, timingSafeEqual, randomInt } from "node:crypto";

function errText(f: () => unknown): string {
  try {
    f();
    return "<no throw>";
  } catch (e) {
    const err = e as Error & { code?: string };
    return err.name + " [" + String(err.code) + "]: " + err.message;
  }
}

// ---- HMAC against the RFC 4231 / RFC 2202 test vectors ----
const jefe = "what do ya want for nothing?";
console.log("sha256 jefe:", createHmac("sha256", "Jefe").update(jefe).digest("hex"));
console.log("sha256 jefe b64:", createHmac("sha256", "Jefe").update(jefe).digest("base64"));
console.log("sha256 jefe b64url:", createHmac("sha256", "Jefe").update(jefe).digest("base64url"));
console.log("md5 jefe:", createHmac("md5", "Jefe").update(jefe).digest("hex"));
console.log("sha1 jefe:", createHmac("sha1", "Jefe").update(jefe).digest("hex"));
console.log("sha224 jefe:", createHmac("sha224", "Jefe").update(jefe).digest("hex"));
console.log("sha384 jefe:", createHmac("sha384", "Jefe").update(jefe).digest("hex"));
console.log("sha512 jefe:", createHmac("sha512", "Jefe").update(jefe).digest("hex"));
// RFC 4231 case 2: key "Jefe", data "what do ya want for nothing?" is case 2; case 1 has the 20-byte 0x0b key
const key1 = Buffer.alloc(20, 0x0b);
console.log("sha256 case1:", createHmac("sha256", key1).update("Hi There").digest("hex"));
console.log("sha512 case1:", createHmac("sha512", key1).update("Hi There").digest("hex"));

// ---- key forms ----
console.log("key utf8:", createHmac("sha256", "é中😀").update("x").digest("hex"));
console.log("key lone surrogate:", createHmac("sha256", "\uD800").update("x").digest("hex"));
console.log("key u8:", createHmac("sha256", new Uint8Array([107, 101, 121])).update("abc").digest("hex"));
console.log("key view offset:", createHmac("sha256", new Uint8Array([0, 107, 101, 121, 0]).subarray(1, 4)).update("abc").digest("hex"));
console.log("key dataview:", createHmac("sha256", new DataView(new Uint8Array([107, 101, 121]).buffer)).update("abc").digest("hex"));
console.log("key empty:", createHmac("sha256", "").update("").digest("hex"));
console.log("key exactly block:", createHmac("sha256", "k".repeat(64)).update("abc").digest("hex"));
console.log("key longer:", createHmac("sha256", "k".repeat(65)).update("abc").digest("hex"));
console.log("key much longer sha512:", createHmac("sha512", "k".repeat(200)).update("abc").digest("hex"));
console.log("key block boundary sha512:", createHmac("sha512", "k".repeat(129)).update("abc").digest("hex"));

// ---- streaming: update may be called many times; the result is the same as one update ----
const one = createHmac("sha256", "key");
const parts = createHmac("sha256", "key");
parts.update("a");
parts.update("b");
console.log("streamed:", parts.update("c").digest("hex") === createHmac("sha256", "key").update("abc").digest("hex"));
console.log("buffer update:", createHmac("sha256", "key").update(Buffer.from("abc")).digest("hex") === one.update("abc").digest("hex"));
console.log("empty updates:", createHmac("sha256", "key").update("").update("abc").digest("hex"));
console.log("update hex encoding:", createHmac("sha256", "key").update("616263", "hex").digest("hex"));

// ---- the object Node returns ----
const h = createHmac("sha256", "k");
console.log("instance:", h.constructor.name);
console.log("digest twice:", JSON.stringify(h.update("a").digest("hex")), JSON.stringify(h.digest("hex")), h.digest().length);
console.log("update after digest:", errText(() => h.update("b")));

// ---- algorithm names ----
console.log("upper:", createHmac("SHA256", "k").update("a").digest("hex"));
console.log("alias sha-256:", createHmac("sha-256", "k").update("a").digest("hex"));
console.log("alias sha2-256:", createHmac("sha2-256", "k").update("a").digest("hex"));
console.log("alias rsa-sha256:", createHmac("RSA-SHA256", "k").update("a").digest("hex"));
console.log("trailing space:", createHmac("sha256 ", "k").update("a").digest("hex"));
console.log("unknown createHmac:", errText(() => createHmac("nope", "k")));
console.log("unknown createHash:", errText(() => createHash("nope")));
console.log("createHash digest twice:", errText(() => { const x = createHash("sha256"); x.update("a"); x.digest(); x.digest(); }));
console.log("createHash alias:", createHash("sha-256").update("a").digest("hex") === createHash("sha256").update("a").digest("hex"));

// ---- timingSafeEqual ----
console.log("tse equal:", timingSafeEqual(Buffer.from("abcd"), Buffer.from("abcd")));
console.log("tse differ:", timingSafeEqual(Buffer.from("abcd"), Buffer.from("abce")));
console.log("tse first byte:", timingSafeEqual(Buffer.from("xbcd"), Buffer.from("abcd")));
console.log("tse empty:", timingSafeEqual(Buffer.alloc(0), Buffer.alloc(0)));
console.log("tse mixed views:", timingSafeEqual(new Uint8Array([1, 2]), Buffer.from([1, 2])));
console.log("tse dataview:", timingSafeEqual(new DataView(new ArrayBuffer(2)), new Uint8Array(2)));
console.log("tse lengths:", errText(() => timingSafeEqual(Buffer.from("ab"), Buffer.from("abc"))));
console.log("tse hmac tags:", timingSafeEqual(createHmac("sha256", "k").update("m").digest(), createHmac("sha256", "k").update("m").digest()));

// ---- randomInt: what is deterministic (the draw itself differs by design) ----
const hits = new Set<number>();
for (let i = 0; i < 300; i++) hits.add(randomInt(3));
console.log("randomInt(3) values:", Array.from(hits).sort((a, b) => a - b).join(","));
const spread = new Set<number>();
for (let i = 0; i < 300; i++) spread.add(randomInt(-2, 2));
console.log("randomInt(-2, 2) values:", Array.from(spread).sort((a, b) => a - b).join(","));
console.log("randomInt(1):", randomInt(1), "integer:", Number.isInteger(randomInt(2, 1000)));
const big = randomInt(0, 281474976710655);
console.log("big range in range:", big >= 0 && big <= 281474976710654, Number.isInteger(big));
for (const bad of [0, 3, -3, 2]) console.log("randomInt(" + bad + "):", errText(() => randomInt(bad)));
console.log("min = max:", errText(() => randomInt(3, 3)));
console.log("reversed:", errText(() => randomInt(5, 3)));
console.log("fraction:", errText(() => randomInt(1.5)));
console.log("min fraction:", errText(() => randomInt(1.5, 4)));
console.log("nan:", errText(() => randomInt(NaN)));
console.log("infinity:", errText(() => randomInt(Infinity)));
console.log("unsafe:", errText(() => randomInt(2 ** 53)));
console.log("too wide:", errText(() => randomInt(2 ** 48)));
console.log("too wide both:", errText(() => randomInt(-(2 ** 48) - 1, 5)));
