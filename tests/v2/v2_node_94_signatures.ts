// crypto keys and signatures: createPrivateKey / createPublicKey / createSecretKey, export, sign / verify one-shot and Sign / Verify
// (RSA PKCS#1 and PSS, ECDSA in DER and r||s, Ed25519), generateKeyPair, errors. (Keys made in the run; RSA PKCS#1 and Ed25519 signatures
// of a fixed key are deterministic and printed.)
import * as crypto from "node:crypto";
import { promisify } from "node:util";

const t = (name: string, f: () => unknown) => {
  try {
    console.log(name, f());
  } catch (e: any) {
    console.log(name, e.name, "|", e.message, "|", Object.entries(e).filter(([k]) => k !== "opensslErrorStack").map(([k, v]) => `${k}=${v}`).join(" "));
  }
};
const edPem = `-----${"BEGIN"} PRIVATE KEY-----
MC4CAQAwBQYDK2VwBCIEIJ1hsZ3v/VpguoRK9JLsLMREScVpezJpGXA7rAMcrn9g
-----END PRIVATE KEY-----
`;
const ed = crypto.createPrivateKey(edPem);
console.log(ed, ed.type, ed.asymmetricKeyType, ed.asymmetricKeyDetails, Object.prototype.toString.call(ed));
console.log(ed.export({ type: "pkcs8", format: "pem" }) === edPem, crypto.createPublicKey(ed).export({ type: "spki", format: "pem" }));
console.log(crypto.sign(null, Buffer.from("message"), ed).toString("base64"));
console.log(crypto.verify(null, Buffer.from("message"), crypto.createPublicKey(edPem), crypto.sign(null, Buffer.from("message"), edPem)));

const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048, publicKeyEncoding: { type: "spki", format: "pem" }, privateKeyEncoding: { type: "pkcs8", format: "pem" } });
const rsa = crypto.createPrivateKey(privateKey), rsaPub = crypto.createPublicKey(publicKey);
console.log(rsa.asymmetricKeyType, rsa.asymmetricKeyDetails, rsaPub, rsaPub.type, rsaPub.equals(crypto.createPublicKey(rsa)), rsa.equals(crypto.createPrivateKey(privateKey)), rsa.equals(ed));
const s1 = crypto.createSign("RSA-SHA256").update("header.").update(Buffer.from("payload")).sign(privateKey, "base64url");
console.log(s1.length, s1 === crypto.sign("sha256", Buffer.from("header.payload"), rsa).toString("base64url"));
console.log(crypto.createVerify("RSA-SHA256").update("header.payload").verify(publicKey, s1, "base64url"), crypto.createVerify("RSA-SHA256").update("header.payloae").verify(publicKey, s1, "base64url"));
const pkcs1 = rsa.export({ type: "pkcs1", format: "pem" }) as string, pub1 = rsaPub.export({ type: "pkcs1", format: "pem" }) as string;
console.log(pkcs1.split("\n")[0], pub1.split("\n")[0], crypto.createPrivateKey(pkcs1).equals(rsa), crypto.createPublicKey(pub1).equals(rsaPub), crypto.createPublicKey(pkcs1).equals(rsaPub));
const der = rsa.export({ type: "pkcs8", format: "der" }), sder = rsaPub.export({ type: "spki", format: "der" });
console.log(crypto.createPrivateKey({ key: der, format: "der", type: "pkcs8" }).equals(rsa), crypto.createPublicKey({ key: sder, format: "der", type: "spki" }).equals(rsaPub));
const pss = { key: rsa, padding: crypto.constants.RSA_PKCS1_PSS_PADDING, saltLength: crypto.constants.RSA_PSS_SALTLEN_DIGEST };
const s2 = crypto.sign("sha512", Buffer.from("x"), pss);
console.log(s2.length, crypto.verify("sha512", Buffer.from("x"), { ...pss, key: rsaPub }, s2), crypto.verify("sha512", Buffer.from("x"), rsaPub, s2));

for (const [curve, digest] of [["P-256", "sha256"], ["secp384r1", "sha384"]] as const) {
  const ec = crypto.generateKeyPairSync("ec", { namedCurve: curve });
  console.log(ec.privateKey.asymmetricKeyType, ec.privateKey.asymmetricKeyDetails);
  const jose = crypto.sign(digest, Buffer.from("x"), { key: ec.privateKey, dsaEncoding: "ieee-p1363" });
  const d = crypto.createSign(digest).update("x").sign(ec.privateKey);
  console.log(jose.length, crypto.verify(digest, Buffer.from("x"), { key: ec.publicKey, dsaEncoding: "ieee-p1363" }, jose), crypto.verify(digest, Buffer.from("x"), ec.publicKey, d), crypto.verify(digest, Buffer.from("x"), ec.publicKey, jose), d[0]);
  const sec1 = ec.privateKey.export({ type: "sec1", format: "pem" }) as string;
  console.log(sec1.split("\n")[0], crypto.createPrivateKey(sec1).equals(ec.privateKey));
}
const secret = crypto.createSecretKey("abc", "utf8");
console.log(secret, secret.type, secret.symmetricKeySize, secret.export(), secret.equals(crypto.createSecretKey(Buffer.from("abc"))));

t("digest", () => crypto.createSign("foo"));
t("one-shot digest", () => crypto.sign("foo", Buffer.from("x"), rsa));
t("bad key", () => crypto.createPrivateKey("hello"));
t("bad public key", () => crypto.createPublicKey("hello"));
t("public key object", () => crypto.createSign("sha256").update("x").sign(rsaPub));
t("no key", () => crypto.createSign("sha256").update("x").sign(undefined as any));
t("ed digest", () => crypto.sign("sha256", Buffer.from("x"), ed));
t("key type", () => crypto.createPrivateKey(5 as any));
t("public of public", () => crypto.createPublicKey(rsaPub as any));
t("sign twice", () => { const s = crypto.createSign("sha256"); s.update("x"); s.sign(rsa); return s.sign(rsa); });
t("curve", () => crypto.generateKeyPairSync("ec", { namedCurve: "nope" }));
t("export type", () => rsa.export({ type: "spki" as any, format: "pem" }));
t("export format", () => rsa.export({ type: "pkcs8", format: "x" as any }));
t("sec1 of rsa", () => rsa.export({ type: "sec1", format: "pem" }));
t("KeyObject", () => new (crypto.KeyObject as any)("secret", {}));
crypto.generateKeyPair("ed25519", {}, (err, pub, priv) => {
  console.log("callback", err, pub.asymmetricKeyType, priv.type);
  crypto.sign(null, Buffer.from("x"), priv, (e, s) => {
    console.log("async sign", e, s.length);
    promisify(crypto.generateKeyPair)("x25519").then((r) => console.log(Object.keys(r), r.publicKey.asymmetricKeyType));
  });
});
