// tsn 对照 Node 的基准：secp256k1.getPublicKey 连做 N 次（每次换一个私钥），输出只有确定的校验值，
// 两边逐字节比对；时间在外面量（REPORT-tsn.md 里写了量法）。
import { secp256k1 } from "./src/secp256k1.ts";
import { bytesToHex } from "./src/_vendor/noble-hashes/utils.ts";

const N = 2000;
const priv = new Uint8Array(32).fill(1);
let acc = 0;
let last = "";
for (let i = 0; i < N; i++) {
  priv[31] = (i & 0xff) + 1;
  priv[30] = (i >> 8) & 0xff;
  const pub = secp256k1.getPublicKey(priv);
  for (let j = 0; j < pub.length; j++) acc = (acc * 31 + pub[j]) >>> 0;
  if (i === N - 1) last = bytesToHex(pub);
}
console.log("n", N, "acc", acc, "last", last);
