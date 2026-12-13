// 期望运行时报错：TsnUnsupportedError
// A guarded WebAssembly load (pi's photon.ts shape): tsn embeds no WASM engine, so the load throws TsnUnsupportedError where it runs
// and the program's own fallback runs, as on a platform without WebAssembly (runtime-unsupported mode, src/codegen/rtunsup.rs).
// Node itself loads the module; the expected output is tsn's (cases-reject/pirest_u01_wasm_guarded.stdout).
const bytes = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0]);
let loaded: WebAssembly.Instance | null = null;
async function load(): Promise<string> {
  try {
    const r = await WebAssembly.instantiate(bytes);
    loaded = r.instance;
    return "wasm";
  } catch (e) {
    const err = e as Error;
    console.log(err instanceof Error, err.name, err.message.startsWith("not supported by tsn: loading a WebAssembly module"));
    return "fallback";
  }
}
function sync(): string {
  try {
    return typeof new WebAssembly.Module(bytes);
  } catch (e) {
    return (e as Error).message;
  }
}
console.log("start");
console.log(sync());
load().then((how) => console.log(how, loaded === null));
