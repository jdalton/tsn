// 期望运行时报错：TsnUnsupportedError
// 编译环境：TSN_STRICT_UNSUPPORTED=0
// Body-level runtime-unsupported covers an arrow function's expression body (it is the function's `return e;`): a body tsn cannot
// compile throws where it would run, not when the program is compiled. `Math` as a value stands for any expression tsn cannot
function describe(src: object, k: number): string {
  return `${typeof src}:${k}`;
}
const ok = (k: number) => describe({}, k);
const bad = (k: number) => describe(Math, k);
console.log(ok(1));
console.log("before");
try {
  console.log(bad(2));
} catch (e) {
  console.log("caught", (e as Error).name);
}
