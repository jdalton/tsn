// 期望运行时报错：tsn: not supported by tsn: loading a WebAssembly module (WebAssembly.instantiate) (main.ts:9)
// 退出码：70
// 环境：TSN_UNSUPPORTED=exit
// TSN_UNSUPPORTED=exit: a runtime-unsupported point exits with status 70 even inside try/catch (for testing).
console.log("before");
async function f(): Promise<void> {
  const bytes = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0]);
  try {
    await WebAssembly.instantiate(bytes);
  } catch {
    console.log("caught");
  }
}
void f();
