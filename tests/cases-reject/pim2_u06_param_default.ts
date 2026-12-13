// 期望运行时报错：TsnUnsupportedError
// 编译环境：TSN_STRICT_UNSUPPORTED=0
// 退出码：1
// A parameter default that cannot be compiled (`Math` as a value; first met as the openai SDK's events.ts `= {}` default, which compiles
// now: tests/cases/pim2_param_default_union_literal.ts) throws where it would be evaluated, only when the argument is undefined; calls
// that pass the argument run normally.
class Events {
  stream(id: string, src: object = Math, extra?: { timeout?: number }): string {
    return `${id}:${typeof src}:${extra?.timeout ?? 0}`;
  }
}
const ev = new Events();
console.log(ev.stream("s1", {}, { timeout: 3 }));
console.log(ev.stream("s2", []));
console.log("before");
console.log(ev.stream("s3"));
console.log("not reached");
