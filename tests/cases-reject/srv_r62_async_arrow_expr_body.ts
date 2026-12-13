// 期望运行时报错：TsnUnsupportedError
// 编译环境：TSN_STRICT_UNSUPPORTED=0
// Body-level runtime-unsupported covers an async arrow's expression body: the body tsn cannot compile rejects the promise where it
function describe(src: object, k: number): string {
  return `${typeof src}:${k}`;
}
const ok = async (k: number) => describe({}, await Promise.resolve(k));
const bad = async (k: number) => describe(Math, await Promise.resolve(k));
async function main(): Promise<void> {
  console.log(await ok(1));
  console.log("before");
  try {
    console.log(await bad(2));
  } catch (e) {
    console.log("caught", (e as Error).name);
  }
}
main();
