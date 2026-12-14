// signing with an Ed25519 / Ed448 key that has no private half: an OpenSSL error (Node 24: ERR_OSSL_NOT_A_PRIVATE_KEY), not a
// crash (OpenSSL 3.0.2 signs with a null private key). The private key still signs and the public key still verifies.
import * as crypto from "node:crypto";

const t = (name: string, f: () => unknown) => {
  try {
    const r = f();
    console.log(name, Buffer.isBuffer(r) ? "Buffer " + r.length : JSON.stringify(r));
  } catch (e: any) {
    console.log(name, e.name, "|", e.message, "|", e.code);
  }
};
const ed25519 = { kty: "OKP", crv: "Ed25519", d: "nWGxne_9WmC6hEr0kuwsxERJxWl7MmkZcDusAxyuf2A", x: "11qYAYKxCrfVS_7TyWQHOg7hcvPapiMlrwIaaPcHURo" };
const ed448 = {
  kty: "OKP", crv: "Ed448",
  d: "HYK7qqyYoYUf5Zhf3PhhzOK8NEt4uINN_FLtS-KxgU2HAvbGCYKgQ8rwlE9iDh3jM3bdRh2-8aKy",
  x: "3vJVo9G1QtT9OFX-OWbsaBNGH9R5CKZEubByAIJQdetbvXGh8yB2EYgDvRgJMt5GD1XX1aPXXVyA",
};
const data = Buffer.from("tsn");
for (const k of [ed25519, ed448]) {
  const pubJwk = { kty: k.kty, crv: k.crv, x: k.x };
  const pub = crypto.createPublicKey({ key: pubJwk, format: "jwk" });
  t(`${k.crv} sign public jwk`, () => crypto.sign(null, data, { key: pubJwk, format: "jwk" }));
  t(`${k.crv} sign public jwk again`, () => crypto.sign(null, data, { key: pubJwk, format: "jwk" }));
  t(`${k.crv} sign public jwk sha256`, () => crypto.sign("sha256", data, { key: pubJwk, format: "jwk" }));
  t(`${k.crv} sign private jwk sha256`, () => crypto.sign("sha256", data, { key: k, format: "jwk" }));
  const sig = crypto.sign(null, data, { key: k, format: "jwk" });
  t(`${k.crv} sign private jwk`, () => sig);
  t(`${k.crv} verify public jwk`, () => crypto.verify(null, data, { key: pubJwk, format: "jwk" }, sig));
  t(`${k.crv} verify public key`, () => crypto.verify(null, data, pub, sig));
  t(`${k.crv} verify wrong data`, () => crypto.verify(null, Buffer.from("x"), pub, sig));
}
