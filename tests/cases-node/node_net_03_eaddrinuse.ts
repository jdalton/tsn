// node:net's Unix abstract-socket listen conflict (lock.ts's listened() relies on it to decide "the lock is held"):
// the second listen on the same path fails, the error's code is EADDRINUSE.
import { createServer } from "node:net";

async function main(): Promise<void> {
  const path = "\0tsn-net-dup-" + process.pid;
  const log: string[] = [];
  const a = createServer(() => {});
  await new Promise<void>((resolve, reject) => {
    a.once("error", reject);
    a.listen(path, resolve);
  });
  log.push("a-listening");
  const b = createServer(() => {});
  await new Promise<void>((resolve) => {
    let done = false;
    const fin = (): void => {
      if (done) return;
      done = true;
      resolve();
    };
    b.once("error", (e) => {
      log.push("b-error:" + (e as NodeJS.ErrnoException).code);
      fin();
    });
    b.listen(path, () => {
      log.push("b-listening");
      fin();
    });
    setTimeout(fin, 10);
  });
  await new Promise<void>((resolve) => a.close(() => resolve()));
  console.log(log.join(","));
}

main();
