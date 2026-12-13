// 期望运行时报错：TsnUnsupportedError
// 编译环境：TSN_STRICT_UNSUPPORTED=0
// 退出码：1
// Body-level runtime-unsupported at the top level of an async function body (the openai SDK's responsePromise `withResponse`:
// `const data = await promise; const { response } = await request; return { data, response, … }`): the statements after the failing
// one never run and use what it would have declared, so they are not generated (they were, and referred to undeclared C locals).
class P {
  a = 1;
}
async function pick(p: Promise<number>, fail: boolean): Promise<string> {
  const a = await p;
  const made = fail ? Object.setPrototypeOf(new P(), {}) : new P();
  const b = await Promise.resolve(made.a + a);
  return `a=${a} b=${b}`;
}
async function main(): Promise<void> {
  try {
    console.log(await pick(Promise.resolve(1), false));
  } catch (e) {
    console.log("stopped:", (e as Error).name, (e as Error).message.endsWith("(main.ts:12)"));
  } finally {
    const t = "finally";
    Object.setPrototypeOf(new P(), {});
    console.log(t);
  }
}
main();
