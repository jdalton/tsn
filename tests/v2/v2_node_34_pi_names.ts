import crypto from "node:crypto";
import buffer from "node:buffer";
import process from "node:process";
const names = ["createPrivateKey", "createPublicKey", "createSecretKey", "createSign", "createVerify", "sign", "verify", "X509Certificate", "KeyObject", "generateKeyPairSync"];
for (const n of names) console.log(n, typeof (crypto as any)[n]);
console.log("resolveObjectURL", typeof buffer.resolveObjectURL, buffer.resolveObjectURL("blob:nodedata:abc"));
const r: any = (process as any).report;
console.log("report", typeof r, typeof r.getReport, r.signal, r.compact);
