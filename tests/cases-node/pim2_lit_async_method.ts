// An object literal returned from a function, with a plain method and an async method that do not use `this` (the openai SDK's
// core/streaming.ts createAbortableSSESource: `return { iterator, start() { … }, async cleanup(failed) { … } }`).
function makeSource(signal: AbortSignal) {
  let closed = false;
  let log: string[] = [];
  const abort = () => {
    log.push("abort");
  };
  return {
    log,
    start() {
      signal.addEventListener("abort", abort, { once: true });
      if (signal.aborted) abort();
    },
    async cleanup(failed: boolean) {
      let cleanupError: unknown;
      try {
        signal.removeEventListener("abort", abort);
      } catch (error) {
        cleanupError = error;
      }
      if (!closed) {
        await Promise.resolve();
        closed = true;
        log.push(failed ? "closed after failure" : "closed");
      }
      if (cleanupError !== undefined) throw cleanupError;
    },
  };
}

async function main(): Promise<void> {
  const c = new AbortController();
  const s = makeSource(c.signal);
  s.start();
  c.abort();
  await s.cleanup(false);
  await s.cleanup(true);
  console.log(s.log.join(" | "));
  const s2 = makeSource(AbortSignal.abort());
  s2.start();
  await s2.cleanup(true);
  console.log(s2.log.join(" | "));
}
main();
