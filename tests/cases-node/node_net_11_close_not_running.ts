// node:net's server.close(cb): when not listening (not yet listen, or already closed), cb receives
// an error whose code is ERR_SERVER_NOT_RUNNING.
import { createServer } from "node:net";

async function main(): Promise<void> {
  const s = createServer(() => {});
  await new Promise<void>((resolve) => {
    s.close((err) => {
      const e = err as unknown as NodeJS.ErrnoException;
      console.log("never", e.code, e.message);
      resolve();
    });
  });

  const s2 = createServer(() => {});
  await new Promise<void>((resolve, reject) => {
    s2.once("error", reject);
    s2.listen(0, "127.0.0.1", resolve);
  });
  await new Promise<void>((resolve) => {
    s2.close(() => {
      s2.close((err) => {
        const e = err as unknown as NodeJS.ErrnoException;
        console.log("after", e.code, e.message);
        resolve();
      });
    });
  });
}

main();
