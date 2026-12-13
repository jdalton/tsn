export {};
function fib(n: number): number {
  return n < 2 ? n : fib(n - 1) + fib(n - 2);
}
let total = 0;
for (let i = 0; i < 10; i++) {
  total += i * 2;
}
console.log("fib", fib(20), total);
const name = "tsn";
console.log(`hello ${name} v${2} ${1 / 3} ${0.1 + 0.2} ${1e21} ${-0} ${5e-7}`);
let s = "";
let k = 0;
while (true) {
  k++;
  if (k % 2 === 0) continue;
  if (k > 9) break;
  s = s + k;
}
console.log(s, k, s === "13579", k == 11);
console.log(1 < 2, "b" > "a", null == undefined, null === undefined, 2 ** 10, 7 % 3, -7 % 3, 1 / 0, -1 / 0, 0 / 0);
console.log(typeof s, typeof k, typeof undefined, typeof null, (5 & 3) | 8, -1 >>> 28, 1 << 31);
let x: number | undefined = undefined;
console.log(x ?? "dflt", x || "or", k || "zero", s && "no", -0);
