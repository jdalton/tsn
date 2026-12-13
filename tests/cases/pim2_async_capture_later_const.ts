// An async function whose closure, created before a const / let declaration, captures that variable (pi's print-mode.ts and rpc-mode.ts:
// `runtimeHost.setRebindSession(async () => { await rebindSession(); })` before `const rebindSession = async () => …`): the box is built at the
// body's head (gcc used to fail: b_rebind undeclared). The same inside a try / catch block, sync or async (pi's grep.ts: `const cleanup`
// uses `onAbort`, declared after it, inside a try).
const hooks: (() => Promise<void>)[] = [];
async function runA(): Promise<never> {
  let count = 0;
  let stop: (() => void) | undefined;
  hooks.push(async () => { await rebind(); });
  const rebind = async (): Promise<void> => { count++; stop?.(); stop = () => console.log("stop", count); };
  await rebind();
  for (const h of hooks) await h();
  stop?.();
  console.log("count", count);
  throw new Error("done");
}
async function runB(): Promise<number> {
  let n = 1;
  hooks.length = 0;
  hooks.push(async () => { await bump(); });
  const bump = async (): Promise<void> => { n *= 3; };
  await hooks[0]();
  return n;
}
function runC(): Promise<string> {
  return new Promise((resolve) => {
    (async () => {
      const log: string[] = [];
      const cleanup = () => { log.push("cleanup"); off(); };
      const onAbort = () => { log.push("abort"); };
      const off = () => { log.push("off " + typeof onAbort); };
      await Promise.resolve();
      onAbort();
      cleanup();
      resolve(log.join(","));
    })();
  });
}
function syncTry(fail: boolean): string {
  const log: string[] = [];
  try {
    const cleanup = () => { log.push("cleanup"); off(); };
    const off = () => { log.push("off"); };
    if (fail) throw new Error("boom");
    cleanup();
  } catch (e) {
    const report = () => { log.push("caught " + msg); };
    const msg = (e as Error).message;
    report();
  }
  return log.join(",");
}
async function asyncTry(): Promise<string> {
  const log: string[] = [];
  try {
    const cleanup = () => { log.push("cleanup"); onAbort(); };
    await Promise.resolve();
    const onAbort = () => { log.push("abort"); };
    cleanup();
  } catch {
    log.push("unexpected");
  }
  return log.join(",");
}
async function check(path: string): Promise<boolean> { await Promise.resolve(); if (path === "bad") throw new Error("no"); return path.length > 2; }
function grepLike(path: string): Promise<string> {
  return new Promise((resolve) => {
    (async () => {
      try {
        const base = await check("root");
        let isDir = false;
        try {
          isDir = await check(path);
        } catch {
          resolve("missing " + path);
          return;
        }
        const log: string[] = [String(base), String(isDir)];
        const cleanup = () => { log.push("cleanup"); stop(); log.push(typeof onAbort); };
        const stop = () => { log.push("stop"); };
        const onAbort = () => { log.push("abort"); stop(); };
        onAbort();
        cleanup();
        resolve(log.join(","));
      } catch (e) {
        resolve("error " + (e as Error).message);
      }
    })();
  });
}
console.log(syncTry(false), "/", syncTry(true));
grepLike("src").then((s) => { console.log("G", s); return grepLike("bad"); }).then((s) => { console.log("G", s); return asyncTry(); }).then((s) => { console.log("T", s); return runC(); }).then((s) => { console.log("C", s); return runB(); }).then((v) => { console.log("B", v); return runA(); }).catch((e: Error) => console.log("end", e.message));
