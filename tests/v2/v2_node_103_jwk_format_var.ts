// JWK keys where the program has no "jwk" string: the format comes from a variable, an options object passed on, or a spread
// (src/nodelib.rs may_use_jwk_in links internal/crypto_jwk.ts for these calls too).
import * as crypto from "node:crypto";

const t = (name: string, f: () => unknown) => {
  try {
    const r: any = f();
    console.log(name, r instanceof crypto.KeyObject ? `${r.type} ${(r as any).asymmetricKeyType}` : JSON.stringify(r));
  } catch (e: any) {
    console.log(name, e.name, "|", e.message, "|", e.code);
  }
};
const fmt = ["j", "w", "k"].join("");
const opts = { format: fmt };
const hex = (s: string) => Buffer.from(s, "hex");
const alice = crypto.createPrivateKey({ key: Buffer.concat([hex("302e020100300506032b656e04220420"), hex("77076d0a7318a57d3c16c17251b26645df4c2f87ebc0992ab177fba51db92c2a")]), format: "der", type: "pkcs8" });
const pub = crypto.createPublicKey(alice);
t("export variable options", () => pub.export(opts as any));
t("export format variable", () => alice.export({ format: fmt } as any));
const j: any = pub.export(opts as any);
t("import spread", () => crypto.createPublicKey({ key: j, ...opts } as any).export(opts as any));
t("import format variable", () => crypto.createPublicKey({ key: j, format: fmt } as any));
const pj: any = alice.export(opts as any);
const keyArg = { key: pj, format: fmt };
t("private import", () => crypto.createPrivateKey(keyArg as any).export(opts as any));
t("dh", () => crypto.diffieHellman({ privateKey: crypto.createPrivateKey(keyArg as any), publicKey: crypto.createPublicKey(keyArg as any) }).toString("hex"));
const exp = (k: crypto.KeyObject, o: any) => k.export(o);
t("export through a function", () => exp(crypto.createSecretKey(Buffer.from("abc")), opts));
