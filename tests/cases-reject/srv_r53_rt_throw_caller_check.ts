// 期望运行时报错：TsnUnsupportedError
// 编译环境：TSN_STRICT_UNSUPPORTED=0
// A function whose body became a runtime-unsupported throw looked non-throwing to the read/write summary (computed from the source),
// so `console.log(bad(2))` skipped the exception check after the call and printed an empty line before the catch ran
// (src/codegen/rtthrow.rs: such functions count as throwing and the pass is redone).
function describe(src: object, k: number): string {
  return `${typeof src}:${k}`;
}
function bad(k: number): string {
  return describe(Math, k);
}
function outer(k: number): string {
  return "<" + bad(k) + ">";
}
console.log(describe({}, 1));
console.log("before");
try {
  console.log(bad(2));
} catch (e) {
  console.log("caught", (e as Error).name);
}
try {
  console.log(outer(3));
} catch (e) {
  console.log("caught", (e as Error).name);
}
