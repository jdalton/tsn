// 期望运行时报错：TsnUnsupportedError
// 编译环境：TSN_STRICT_UNSUPPORTED=0
// 退出码：1
// After a body statement becomes a runtime-unsupported throw, a hoisted function declaration below it that uses what the dropped
// statement declares (the openai SDK's Stream.fromSSEResponse: `const logger = …` fails, `async function* iterator()` reads logger)
// can never be called, so it is not generated (it was, capturing an undeclared C local). A hoisted function that an earlier
// statement calls is still generated.
class P {
  a = 1;
}
function run(): string {
  const r = helper();
  console.log(r);
  const tag = Object.setPrototypeOf(new P(), {}) as P;
  function inner(): string {
    return String(tag.a) + helper();
  }
  function helper(): string {
    return "h";
  }
  return inner();
}
console.log(run());
