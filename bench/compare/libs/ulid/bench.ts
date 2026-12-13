import { ulid, monotonicFactory, decodeTime, isValid, ulidToUUID, uuidToULID } from "./source/index.js";

// 固定的随机数源，生成 / 解析 / 转换各 20 万次
let seed = 7;
const lcg = () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};
const T = 1700000000000;
const t0 = Date.now();
const mono = monotonicFactory(lcg);
let sum = 0, ok = 0, len = 0;
let last = "";
for (let i = 0; i < 200000; i++) {
  const id = ulid(T + i, lcg);
  sum += decodeTime(id) - T;
  if (isValid(id)) ok++;
  last = mono(T + (i >> 4));
  if ((i & 3) === 0) len += uuidToULID(ulidToUUID(id)).length;
}
console.log(sum, ok, len, last);
console.error("ulid", Date.now() - t0);
