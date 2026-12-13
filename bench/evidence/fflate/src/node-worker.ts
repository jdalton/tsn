// tsn patch (class B, see PATCHES.md): the original file probes for Worker with require('worker_threads'), and if present hands the JS source assembled at runtime
// to the Worker to execute (eval: true). After compiling to native code there is no JS engine to run this source, and this is a genuine dynamism requirement,
// so here only the "no Worker" branch from the original file is kept (verbatim), with the probe removed. The sync API does not go through this file.
type WorkerLike = { terminate(): void; postMessage(msg: unknown, transfer?: ArrayBuffer[]): void };

export default (_: string, __: number, ___: unknown, ____: ArrayBuffer[], cb: (err: Error, msg: null) => void): WorkerLike => {
  queueMicrotask(() => cb(new Error('async operations unsupported - update to Node 12+ (or Node 10-11 with the --experimental-worker CLI flag)'), null));
  const NOP = () => {};
  return {
    terminate: NOP,
    postMessage: NOP
  };
}
