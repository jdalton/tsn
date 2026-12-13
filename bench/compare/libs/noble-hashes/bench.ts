// 性能对比：同一份 @noble/hashes 源码，在 32 MB 数据上算各种哈希。时间打到 stderr，结果打到 stdout（三方要一样）。
import { sha256, sha512 } from "./src/sha2.ts";
import { sha1, md5 } from "./src/legacy.ts";
import { bytesToHex } from "./src/utils.ts";

const N = 32 * 1024 * 1024;
const data = new Uint8Array(N);
let x = 12345;
for (let i = 0; i < N; i++) {
  x = (x * 1103515245 + 12345) % 2147483648;
  data[i] = x & 255;
}
function run(name: string, f: (d: Uint8Array) => Uint8Array): void {
  const t0 = Date.now();
  const h = f(data);
  const ms = Date.now() - t0;
  console.log(name, bytesToHex(h));
  console.error(name + " " + ms + " ms");
}
run("sha256", (d) => sha256(d));
run("sha512", (d) => sha512(d));
run("sha1", (d) => sha1(d));
run("md5", (d) => md5(d));
// 很多小消息：对象创建、短输入的开销
const t0 = Date.now();
let acc = 0;
for (let i = 0; i < 200000; i++) {
  const h = sha256(data.subarray(i, i + 55));
  acc = (acc + h[0]) % 1000003;
}
console.log("small", acc);
console.error("small " + (Date.now() - t0) + " ms");
