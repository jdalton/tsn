// crypto.createCipheriv / createDecipheriv: AES-GCM with tags and associated data, CBC, CTR, ECB, ChaCha20-Poly1305, output encodings, errors
import * as crypto from "node:crypto";
import { createCipheriv, createDecipheriv, createSecretKey, createHmac } from "node:crypto";

const t = (name: string, f: () => unknown) => {
  try {
    console.log(name, f());
  } catch (e: any) {
    console.log(name, e.name, "|", e.message, "|", Object.entries(e).map(([k, v]) => `${k}=${v}`).join(" "));
  }
};
const key = Buffer.from("000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f", "hex");
const iv12 = Buffer.alloc(12, 2), iv16 = Buffer.alloc(16, 3);
const text = "The quick brown fox — 敏捷的狐狸 jumps over the lazy dog";

for (const [name, klen, iv] of [["aes-256-gcm", 32, iv12], ["aes-128-gcm", 16, iv16], ["chacha20-poly1305", 32, iv12]] as [any, number, Buffer][]) {
  const c = createCipheriv(name, key.subarray(0, klen), iv, name === "chacha20-poly1305" ? { authTagLength: 16 } as any : undefined) as any;
  c.setAAD(Buffer.from("header"), { plaintextLength: Buffer.byteLength(text) });
  const enc = c.update(text, "utf8", "hex") + c.final("hex");
  const tag = c.getAuthTag();
  console.log(name, enc, tag.toString("hex"));
  const dec = (tag2: Buffer, aad: string) => {
    const d = createDecipheriv(name, key.subarray(0, klen), iv, name === "chacha20-poly1305" ? { authTagLength: 16 } as any : undefined) as any;
    d.setAuthTag(tag2).setAAD(Buffer.from(aad));
    return d.update(enc, "hex", "utf8") + d.final("utf8");
  };
  t("ok", () => dec(tag, "header") === text);
  t("bad tag", () => dec(Buffer.alloc(16), "header"));
  t("bad aad", () => dec(tag, "other"));
}
for (const [name, klen, ivlen] of [["aes-256-cbc", 32, 16], ["aes-192-cbc", 24, 16], ["AES-128-CTR", 16, 16], ["aes-256-ecb", 32, 0], ["aes256", 32, 16]] as [string, number, number][]) {
  const iv = ivlen ? iv16 : null;
  const c = createCipheriv(name, key.subarray(0, klen), iv);
  const parts: Buffer[] = [];
  for (let i = 0; i < text.length; i += 7) parts.push(c.update(text.slice(i, i + 7), "utf8"));
  parts.push(c.final());
  const enc = Buffer.concat(parts);
  const d = createDecipheriv(name, key.subarray(0, klen), iv);
  console.log(name, enc.toString("base64"), parts.map((p) => p.length).join(","), d.update(enc, undefined, "utf8") + d.final("utf8") === text);
}
{
  const c = createCipheriv("aes-256-cbc", createSecretKey(key), "0123456789abcdef").setAutoPadding(false);
  console.log(c.update(Buffer.alloc(32), undefined, "base64url") + c.final("base64url"));
}
const big = createCipheriv("aes-256-gcm", key, iv12);
let h = crypto.createHash("sha256");
for (let i = 0; i < 50; i++) h.update(big.update(Buffer.alloc(40000, i)));
h.update(big.final());
console.log(h.digest("hex"), big.getAuthTag());

t("unknown", () => createCipheriv("foo", key, iv12));
t("keylen", () => createCipheriv("aes-256-gcm", Buffer.alloc(16), iv12));
t("iv", () => createCipheriv("aes-256-cbc", key, iv12));
t("iv null", () => createCipheriv("aes-256-cbc", key, null));
t("gcm iv0", () => createCipheriv("aes-256-gcm", key, Buffer.alloc(0)));
t("ecb iv", () => createCipheriv("aes-256-ecb", key, iv12));
t("key type", () => createCipheriv("aes-256-cbc", 5 as any, iv16));
t("no tag", () => { const d = createDecipheriv("aes-256-gcm", key, iv12); d.update("00", "hex"); return d.final(); });
t("tag length", () => createDecipheriv("aes-256-gcm", key, iv12).setAuthTag(Buffer.alloc(5)));
t("tag option", () => createCipheriv("aes-256-gcm", key, iv12, { authTagLength: 5 }));
t("tag 12", () => { const c = createCipheriv("aes-256-gcm", key, iv12, { authTagLength: 12 }); c.final(); return c.getAuthTag().length; });
t("tag twice", () => createDecipheriv("aes-256-gcm", key, iv12).setAuthTag(Buffer.alloc(16)).setAuthTag(Buffer.alloc(16)));
t("bad decrypt", () => { const d = createDecipheriv("aes-256-cbc", key, iv16); d.update(Buffer.alloc(16)); return d.final(); });
t("bad length", () => { const d = createDecipheriv("aes-256-cbc", key, iv16); d.update(Buffer.alloc(15)); return d.final(); });
t("final twice", () => { const d = createCipheriv("aes-256-cbc", key, iv16); d.final(); return d.final(); });
t("update after final", () => { const d = createCipheriv("aes-256-cbc", key, iv16); d.final(); return d.update("x"); });
t("early tag", () => createCipheriv("aes-256-gcm", key, iv12).getAuthTag());
t("cbc tag", () => { const c = createCipheriv("aes-256-cbc", key, iv16) as any; c.final(); return c.getAuthTag(); });
t("cbc aad", () => (createCipheriv("aes-256-cbc", key, iv16) as any).setAAD(Buffer.alloc(1)));
t("encodings", () => { const c = createCipheriv("aes-256-cbc", key, iv16); c.update("x", "utf8", "hex"); return c.final("base64"); });
t("data", () => createCipheriv("aes-256-cbc", key, iv16).update(5 as any));
console.log(createHmac("sha256", createSecretKey(Buffer.from("k"))).update("x").digest("hex") === createHmac("sha256", "k").update("x").digest("hex"));
