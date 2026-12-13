// node:crypto JWK import (createPublicKey / createPrivateKey / sign / verify / diffieHellman with format "jwk") and export
// (KeyObject.export({ format: "jwk" })): RFC 8037 (Ed25519, X25519 from RFC 7748) and RFC 7517 (EC P-256) vectors, fixed RSA,
// P-384, P-521, secp256k1, Ed448 and X448 keys, round trips of generated keys of every type, oct, and every error.
import * as crypto from "node:crypto";

const show = (r: any): string => {
  if (r instanceof crypto.KeyObject) {
    const k = r as any;
    if (k.type === "secret") return "secret " + JSON.stringify(k.export({ format: "jwk" }));
    const der = k.export({ format: "der", type: k.type === "public" ? "spki" : "pkcs8" }).toString("hex");
    return `${k.type} ${k.asymmetricKeyType} ${JSON.stringify(k.export({ format: "jwk" }))} ${der}`;
  }
  return Buffer.isBuffer(r) ? "Buffer " + r.toString("hex") : JSON.stringify(r);
};
const t = (name: string, f: () => unknown) => {
  try {
    console.log(name, show(f()));
  } catch (e: any) {
    console.log(name, e.name, "|", e.message, "|", e.code);
  }
};
const jwkOf = (k: any) => JSON.stringify(Object.keys(k)) + " " + JSON.stringify(k);
const pub = (key: any) => crypto.createPublicKey({ key, format: "jwk" });
const priv = (key: any) => crypto.createPrivateKey({ key, format: "jwk" });
const b64u = (hex: string) => Buffer.from(hex, "hex").toString("base64url");

// RFC 8037 A.1-A.4: the Ed25519 key, its signature of the JWS input
const ed = { kty: "OKP", crv: "Ed25519", d: "nWGxne_9WmC6hEr0kuwsxERJxWl7MmkZcDusAxyuf2A", x: "11qYAYKxCrfVS_7TyWQHOg7hcvPapiMlrwIaaPcHURo" };
t("8037 ed25519 priv", () => priv(ed));
t("8037 ed25519 pub", () => pub({ kty: ed.kty, crv: ed.crv, x: ed.x }));
t("8037 ed25519 pub of priv", () => pub(ed));
const jws = "eyJhbGciOiJFZERTQSJ9.RXhhbXBsZSBvZiBFZDI1NTE5IHNpZ25pbmc";
t("8037 A.4 sign", () => crypto.sign(null, Buffer.from(jws), { key: ed, format: "jwk" }).toString("base64url"));
t("8037 A.5 verify", () => crypto.verify(null, Buffer.from(jws), { key: { kty: "OKP", crv: "Ed25519", x: ed.x }, format: "jwk" },
  Buffer.from("hgyY0il_MGCjP0JzlnLWG1PPOt7-09PGcvMg3AIbQR6dWbhijcNR4ki4iylGjg5BhVsPt9g7sVvpAr_MuM0KAg", "base64url")));
// RFC 8037 A.6 / RFC 7748 6.1: X25519
const alice = { kty: "OKP", crv: "X25519", d: b64u("77076d0a7318a57d3c16c17251b26645df4c2f87ebc0992ab177fba51db92c2a"), x: b64u("8520f0098930a754748b7ddcb43ef75a0dbf3a0d26381af4eba4a98eaa9b4e6a") };
const bobX = { kty: "OKP", crv: "X25519", x: b64u("de9edb7d7b7dc1b4d35b61c2ece435373f8343c85b78674dadfc7e146f882b4f") };
t("7748 alice", () => priv(alice));
t("7748 bob pub", () => pub(bobX));
t("7748 shared", () => crypto.diffieHellman({ privateKey: priv(alice), publicKey: pub(bobX) }));
t("7748 shared jwk args", () => crypto.diffieHellman({ privateKey: { key: alice, format: "jwk" } as any, publicKey: { key: bobX, format: "jwk" } as any }));
// RFC 7517 A.1 / A.2: the P-256 key
const p256 = { kty: "EC", crv: "P-256", x: "MKBCTNIcKUSDii11ySs3526iDZ8AiTo7Tu6KPAqv7D4", y: "4Etl6SRW2YiLUrN5vfvVHuhp7x8PxltmWWlbbM4IFyM", d: "870MB6gfuTJ4HtUnUvYMyJpr5eUZNP4Bk43bVdj3eAE", use: "enc", kid: "1" };
t("7517 p256 priv", () => priv(p256));
t("7517 p256 pub", () => pub({ kty: "EC", crv: "P-256", x: p256.x, y: p256.y }));
t("7517 p256 details", () => priv(p256).asymmetricKeyDetails);
t("p256 sign/verify", () => {
  const s = crypto.sign("sha256", Buffer.from("data"), { key: p256, format: "jwk" });
  return crypto.verify("sha256", Buffer.from("data"), { key: p256, format: "jwk" }, s) && crypto.verify("sha256", Buffer.from("data"), pub(p256), s);
});
t("p256 crv alias", () => pub({ kty: "EC", crv: "prime256v1", x: p256.x, y: p256.y }));
t("p256 x leading zeros", () => pub({ kty: "EC", crv: "P-256", x: b64u("0000" + Buffer.from(p256.x, "base64url").toString("hex")), y: p256.y }));
// fixed keys of the other types
const rsa = {"kty":"RSA","n":"vsKlcwQ0z5Z2lD4taf3qtWtphN-N0bxWEXXc7smMckdppAS8KYzmUFMA0IrA3B7oriMUy5MrS7a8aJPzwFReOzxZ0JcMZSWzUMyL0ChPw3pfsBvfF6eeCzAnnGZtIm1otFvW6yW8zm8kvaX1AsN5Ry0nN322hpW4nSuFleedGdM","e":"AQAB","d":"lvKJXzj93SIP1QBaiVuupT5IsicAHu3sIUblu2JrK2bM9kf06OAgw4DazSpusAAZWOpToz9ibDg-YHZq1E8ufExaAyG_zk5N37konjHQntlsv3p9H6cHytMJj5EvzdNITwK5BBmxRko96RD3JLbQW6NGT4-dG5pkNx5R6i2KSkk","p":"7udUfJ_TesHGnAU8pIc1RlDts-ajPpojTbzI5QjSGbSmkyDxQc20_eUyFPXUGy_f3lo27BPJtxKGyDnBeale1w","q":"zGlXDmYw2nI6ch6lq0BYZ9LJa3AZXIEKeFsBvJVIjnnn4vuJZQ9jjQodx7OfFKB9idxikqY4ys4a1oIVgS_pZQ","dp":"i8p4uWOcD1yLpoe58FvdZIO-U2JFa0AuIDKzKrF6nugCAF1qTiLcISSXpYQi1LWyvRz0vjbl9WW10DtbZqEgiQ","dq":"ceQjeEdh4uSQQfNndRJF75sXVMBBsTPIxKRYRF2c7p1noSVrOR6o5fWEADfJY_HD4KMlXPY2YHETrP8PwkoSrQ","qi":"2SLGouF9BElOJW11Sw7Hh1cDgAbpkA5NXdyOBuJ2d50uWKPSCwcGcZM9_MV4LMudD32pohEHLzXjNTUwwv_XHw"};
const p384 = {"kty":"EC","x":"xNzjRo62sN_zwyHaQBjWfKzej1u6YyJ6fkk9XbxdrelUfS677KcdhTds5ipD-lbn","y":"zWF7KB5iKCN26RvOF_japt9grTfWH3cl7uZkLmXpaVVKAaJzOtSLhfzrSuT8Fua1","crv":"P-384","d":"wU_Hog-S6YRVK9JQ1zjOos4wn2Y3VLcP0RwMZDhVefjd8OTqM3j_MlhS85GaG87D"};
const p521 = {"kty":"EC","x":"AfBk4VfurtqDPz5Go0r0AB8dbd8FIORWGW647brCpxG3j6U0E66CEa2pAaqn_Az_YfxGCvrdPTJEg8Sehrty-w6A","y":"AZnkwS3p8RlDL41p3X6630NqOhN925qEwmr8dd71Ujxm5Etd8fgGaTqYlK8AK-1DPN6GTVfu8tcX_CLnQs_8XDaX","crv":"P-521","d":"ADUY5maztdnW7YJoyqwBpXi26YzTT2mc_Yk-wQWFyF3tFAjgOr7UQ4auKYVpl4aEevctq3-SeswwrrUQPey8134M"};
const k1 = {"kty":"EC","x":"BlbNCgd2bAtJTc6gNpgVNyqVVL__6IgAjJQca-LboBc","y":"_u5XU1qUhuNqiIgUesHEqU8yBTNYsLu4Pim_V24EJAY","crv":"secp256k1","d":"H6ctbqozhkKu4rWePQ7GYA7n7OgDRla4y6wAOfLTzKc"};
const ed448 = {"kty":"OKP","crv":"Ed448","x":"7RRWmcbQ4zZ9Mkm7M3tlH5UWyvtu5nb4vl_SnS_AdfPSCwuKZmuAfi_PKJX-9237zzg44mFdKsUA","d":"aKL-egVoTygb2wc_TdTan-lI6dQ6DqMCMMPwNJ4PO6jplzAGEnj73XwH_ZSZd8w7L1VsJXzB96P8"};
const x448 = {"kty":"OKP","crv":"X448","x":"Dmyy8UJgLQCd8e_EcfSl6yi0Z9DyXwEp3SdTqBvlzY1Gjb-JIpp3MbZDxjjZlTbhhbMYGV3g8wQ","d":"PMpBPVNw_I3aapSBednGfOYDw3lrV0u_BzagrzIsJ9RVkT88Hkd70bG3f5fblnfhGMmlZWZPG8c"};
for (const [name, k] of [["rsa", rsa], ["p384", p384], ["p521", p521], ["secp256k1", k1], ["ed448", ed448], ["x448", x448]] as [string, any][]) {
  t(name + " priv", () => priv(k));
  t(name + " pub", () => pub(k));
  t(name + " key order", () => jwkOf(priv(k).export({ format: "jwk" })));
}
t("rsa details", () => { const d = pub(rsa).asymmetricKeyDetails as any; return [d.modulusLength, String(d.publicExponent)]; });
t("rsa sign", () => crypto.sign("sha256", Buffer.from("data"), { key: rsa, format: "jwk" }));
t("rsa verify", () => crypto.verify("sha256", Buffer.from("data"), { key: { kty: "RSA", n: rsa.n, e: rsa.e }, format: "jwk" }, crypto.sign("sha256", Buffer.from("data"), priv(rsa))));
t("rsa pss sign/verify", () => { const s = crypto.sign("sha256", Buffer.from("x"), { key: rsa, format: "jwk", padding: crypto.constants.RSA_PKCS1_PSS_PADDING } as any); return crypto.verify("sha256", Buffer.from("x"), { key: rsa, format: "jwk", padding: crypto.constants.RSA_PKCS1_PSS_PADDING } as any, s); });
t("ed448 sign", () => crypto.sign(null, Buffer.from("data"), { key: ed448, format: "jwk" }));
t("x448 dh self", () => crypto.diffieHellman({ privateKey: priv(x448), publicKey: pub(x448) }));
t("p384 equals", () => priv(p384).equals(crypto.createPrivateKey(priv(p384).export({ format: "pem", type: "sec1" }))));
t("pem to jwk", () => crypto.createPublicKey(pub(p521).export({ format: "pem", type: "spki" }) as string).export({ format: "jwk" }));

// generated keys: export → import → the same key
const gen: [string, any][] = [["rsa", { modulusLength: 1024 }], ["rsa", { modulusLength: 2048 }], ["ec", { namedCurve: "P-256" }], ["ec", { namedCurve: "P-384" }],
  ["ec", { namedCurve: "P-521" }], ["ec", { namedCurve: "secp256k1" }], ["ed25519", {}], ["x25519", {}], ["ed448", {}], ["x448", {}]];
for (const [type, o] of gen) {
  for (let i = 0; i < 4; i++) {
    t(`round trip ${type} ${o.namedCurve ?? o.modulusLength ?? ""} ${i}`, () => {
      const { publicKey, privateKey } = crypto.generateKeyPairSync(type as any, o) as any;
      const pj = publicKey.export({ format: "jwk" }), sj = privateKey.export({ format: "jwk" });
      const p2 = pub(pj), s2 = priv(sj), p3 = pub(sj);
      const same = (a: any, b: any, t: string) => a.export({ format: "der", type: t }).equals(b.export({ format: "der", type: t }));
      const lens = Object.keys(sj).filter((k) => k !== "kty" && k !== "crv").map((k) => k + ":" + (k === "n" || k === "d" || k[0] === "p" || k[0] === "q" || k[0] === "d" ? "" : Buffer.from(sj[k], "base64url").length));
      return [p2.equals(publicKey), s2.equals(privateKey), p3.equals(publicKey), same(p2, publicKey, "spki"), same(s2, privateKey, "pkcs8"),
        JSON.stringify(s2.export({ format: "jwk" })) === JSON.stringify(sj), JSON.stringify(p2.export({ format: "jwk" })) === JSON.stringify(pj), lens.join(" ")];
    });
  }
}

// secret keys
t("oct", () => crypto.createSecretKey(Buffer.from("hello?>")).export({ format: "jwk" }));
t("oct empty", () => crypto.createSecretKey(Buffer.alloc(0)).export({ format: "jwk" }));
t("oct 32", () => crypto.createSecretKey(Buffer.from("ff".repeat(32), "hex")).export({ format: "jwk" }));
t("oct bad format", () => (crypto.createSecretKey(Buffer.from("k")) as any).export({ format: "pem" }));
// export options
const rk = priv(rsa);
t("priv passphrase", () => rk.export({ format: "jwk", passphrase: "x" } as any));
t("priv cipher", () => Object.keys(rk.export({ format: "jwk", cipher: "aes-128-cbc" } as any)).length);
t("pub passphrase", () => pub(rsa).export({ format: "jwk", passphrase: "x" } as any));
t("pub type", () => pub(rsa).export({ format: "jwk", type: "pkcs1" } as any));
t("secp224r1 pub", () => crypto.generateKeyPairSync("ec", { namedCurve: "secp224r1" }).publicKey.export({ format: "jwk" }));
t("secp224r1 priv", () => crypto.generateKeyPairSync("ec", { namedCurve: "secp224r1" }).privateKey.export({ format: "jwk" }));
t("secp224r1 import", () => { const k = crypto.generateKeyPairSync("ec", { namedCurve: "secp224r1" }).publicKey; const d = k.export({ format: "der", type: "spki" }) as Buffer; const pt = d.subarray(d.length - 56);
  return pub({ kty: "EC", crv: "P-224", x: pt.subarray(0, 28).toString("base64url"), y: pt.subarray(28).toString("base64url") }).equals(k); });

// errors and edge cases of import
const x = "v3WQvLssIM8CsmMJbFssGvx3-mUp2hR9DpNHxjWnrBU", d = "6MDkxAx0MIMJAUfJ9xf42abbgAWx2OGkIN1ZoXEJGkM";
t("okp priv", () => priv({ kty: "OKP", crv: "X25519", x, d }));
t("okp priv wrong x", () => priv({ kty: "OKP", crv: "X25519", x: "AAAA", d }));
t("okp priv other x", () => priv({ kty: "OKP", crv: "X25519", x: bobX.x, d }));
t("okp pub of priv wrong x", () => pub({ kty: "OKP", crv: "X25519", x: bobX.x, d }));
t("okp priv no x", () => priv({ kty: "OKP", crv: "X25519", d }));
t("okp priv no d", () => priv({ kty: "OKP", crv: "X25519", x }));
t("okp d number", () => pub({ kty: "OKP", crv: "X25519", x, d: 1 }));
t("okp d null", () => pub({ kty: "OKP", crv: "X25519", x, d: null }));
t("okp pub short", () => pub({ kty: "OKP", crv: "X25519", x: "AAAA" }));
t("okp priv short d", () => priv({ kty: "OKP", crv: "X25519", x, d: "AAAA" }));
t("okp std base64", () => pub({ kty: "OKP", crv: "X25519", x: Buffer.from(x, "base64url").toString("base64") }));
t("okp padded", () => pub({ kty: "OKP", crv: "X25519", x: x + "=" }));
t("okp junk chars", () => pub({ kty: "OKP", crv: "X25519", x: "!!" + x.slice(0, 10) + " " + x.slice(10) }));
t("okp crv case", () => pub({ kty: "OKP", crv: "x25519", x }));
t("okp crv P-256", () => pub({ kty: "OKP", crv: "P-256", x }));
t("okp crv number", () => pub({ kty: "OKP", crv: 5, x }));
t("okp x number", () => pub({ kty: "OKP", crv: "X25519", x: 5 }));
t("okp ed448 len", () => pub({ kty: "OKP", crv: "Ed448", x }));
t("okp x448 len", () => pub({ kty: "OKP", crv: "X448", x }));
t("kty oct", () => pub({ kty: "oct", k: "AAAA" }));
t("kty oct priv", () => priv({ kty: "oct", k: "AAAA" }));
t("kty lower", () => pub({ kty: "okp", crv: "X25519", x }));
t("kty missing", () => pub({ crv: "X25519", x }));
t("kty number", () => pub({ kty: 1 }));
t("key string", () => crypto.createPublicKey({ key: "abc", format: "jwk" } as any));
t("key null", () => crypto.createPublicKey({ key: null, format: "jwk" } as any));
t("key array", () => crypto.createPublicKey({ key: [], format: "jwk" } as any));
t("key buffer", () => crypto.createPublicKey({ key: Buffer.alloc(3), format: "jwk" } as any));
t("key function", () => crypto.createPublicKey({ key: Object.assign(() => 1, { kty: "OKP", crv: "X25519", x }), format: "jwk" } as any));
t("key undefined", () => crypto.createPrivateKey({ format: "jwk" } as any));
t("key object", () => crypto.createPublicKey({ key: pub(bobX), format: "jwk" } as any));
t("ec unknown curve", () => pub({ kty: "EC", crv: "P-999", x: p256.x, y: p256.y }));
t("ec unknown curve no x", () => pub({ kty: "EC", crv: "nope" }));
t("ec crv number", () => pub({ kty: "EC", crv: 1, x: p256.x, y: p256.y }));
t("ec no y", () => pub({ kty: "EC", crv: "P-256", x: p256.x }));
t("ec not on curve", () => pub({ kty: "EC", crv: "P-256", x: p256.x, y: p256.x }));
t("ec short x", () => pub({ kty: "EC", crv: "P-256", x: "AQ", y: p256.y }));
t("ec wrong curve", () => pub({ kty: "EC", crv: "P-384", x: p256.x, y: p256.y }));
t("ec not a curve", () => pub({ kty: "EC", crv: "sha256", x: p256.x, y: p256.y }));
t("ec priv no d", () => priv({ kty: "EC", crv: "P-256", x: p256.x, y: p256.y }));
t("ec priv wrong d", () => priv({ ...p256, d: x }));
t("ec priv d zero", () => priv({ ...p256, d: "" }));
t("ec priv d number", () => priv({ ...p256, d: 7 }));
t("ec pub of wrong d", () => pub({ ...p256, d: x }));
t("ec x too long", () => pub({ kty: "EC", crv: "P-256", x: b64u("ff".repeat(33)), y: p256.y }));
t("rsa no n", () => pub({ kty: "RSA", e: rsa.e }));
t("rsa e number", () => pub({ kty: "RSA", n: rsa.n, e: 3 }));
t("rsa no qi", () => priv({ ...rsa, qi: undefined }));
t("rsa wrong p", () => priv({ ...rsa, p: "AQ" }));
t("rsa swapped p q", () => priv({ ...rsa, p: rsa.q, q: rsa.p }));
t("rsa d number", () => priv({ ...rsa, d: 1 }));
t("rsa priv no d", () => priv({ kty: "RSA", n: rsa.n, e: rsa.e }));
t("rsa pub oth", () => pub({ kty: "RSA", n: rsa.n, e: rsa.e, oth: [] }));
t("rsa priv oth not array", () => priv({ ...rsa, oth: {} }));
t("rsa priv oth empty", () => priv({ ...rsa, oth: [] }));
t("rsa pub of priv", () => pub(rsa));
t("rsa leading zeros", () => pub({ kty: "RSA", n: b64u("0000" + Buffer.from(rsa.n, "base64url").toString("hex")), e: "AAEAAQ" }));
t("sign with public jwk", () => crypto.sign("sha256", Buffer.from("a"), { key: { kty: "RSA", n: rsa.n, e: rsa.e }, format: "jwk" }));
t("sign with public ed25519 jwk", () => crypto.sign(null, Buffer.from("a"), { key: { kty: "OKP", crv: "Ed25519", x: ed.x }, format: "jwk" }));
t("sign with public ec jwk", () => crypto.sign("sha256", Buffer.from("a"), { key: { kty: "EC", crv: "P-256", x: p256.x, y: p256.y }, format: "jwk" }));
t("dh with public jwk as private", () => crypto.diffieHellman({ privateKey: { key: bobX, format: "jwk" } as any, publicKey: pub(alice) }));
t("sign bad jwk", () => crypto.sign("sha256", Buffer.from("a"), { key: { kty: "RSA" }, format: "jwk" }));
t("verify bad jwk", () => crypto.verify("sha256", Buffer.from("a"), { key: "x", format: "jwk" } as any, Buffer.alloc(1)));
t("dh jwk priv only x", () => crypto.diffieHellman({ privateKey: priv(alice), publicKey: { key: { kty: "OKP", crv: "X25519", x: "AA" }, format: "jwk" } as any }));
let gets: string[] = [];
const spy = new Proxy({ kty: "EC", crv: "P-256", x: p256.x, y: p256.y, d: p256.d } as any, { get(o, k) { gets.push(String(k)); return o[k]; } });
t("ec getters", () => (priv(spy), gets.join(",")));
