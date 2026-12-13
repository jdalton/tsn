// A const holding the global object inside a function (the openai SDK's isRunningInBrowserOrBrowserWorker: `const scope = globalThis as any`,
// then probes `typeof scope.WorkerGlobalScope === 'function' && scope instanceof scope.WorkerGlobalScope && …`): the const is not
// generated, the probe is answered at compile time, and the && chain after a false probe is not generated (it never runs).
function inWorker(): boolean {
  const scope = globalThis as any;
  return (
    typeof scope.WorkerGlobalScope === "function" &&
    scope instanceof scope.WorkerGlobalScope &&
    scope.process?.versions?.node === undefined &&
    scope.Deno === undefined
  );
}
console.log(inWorker());
