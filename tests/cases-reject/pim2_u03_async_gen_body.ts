// 期望运行时报错：TsnUnsupportedError
// 编译环境：TSN_STRICT_UNSUPPORTED=0
// Body-level runtime-unsupported inside an async generator (pi's core/tools/read.ts readLocalFileChunks): values yielded before the
// failing statement arrive, then the pending next() rejects with TsnUnsupportedError; a guard around for-await sees it.
class P {
  a = 1;
}
async function* chunks(fail: boolean): AsyncIterable<number> {
  yield 1;
  const x = await Promise.resolve(2);
  yield x;
  if (fail) {
    Object.setPrototypeOf(new P(), {});
    yield 99;
  }
  yield 3;
}
async function main(): Promise<void> {
  for await (const v of chunks(false)) console.log("ok", v);
  try {
    for await (const v of chunks(true)) console.log("got", v);
  } catch (e) {
    console.log("stopped:", (e as Error).name, (e as Error).message.endsWith("(main.ts:13)"));
  }
}
main();
