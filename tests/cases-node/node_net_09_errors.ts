// node:net errors: connect refused, listen in use, hostname can't be resolved. Compare code / message / errno / syscall /
// address / port / hostname (for the port use a boolean equal to the listening port, to avoid the two runs getting different ports).
import { connect, createServer } from "node:net";

interface NetErr {
  message?: string;
  code?: string;
  errno?: number;
  syscall?: string;
  address?: string;
  port?: number;
  hostname?: string;
}

async function main(): Promise<void> {
  await new Promise<void>((resolve) => {
    const c = connect(1, "127.0.0.1");
    c.on("error", (e) => {
      const err = e as unknown as NetErr;
      console.log("refused", err.code, JSON.stringify(err.message), err.errno, err.syscall, err.address, err.port);
      resolve();
    });
  });

  const s1 = createServer(() => {});
  await new Promise<void>((resolve, reject) => {
    s1.once("error", reject);
    s1.listen(0, "127.0.0.1", resolve);
  });
  const addr = s1.address();
  if (addr === null || typeof addr === "string") throw new Error("no address");
  const port = addr.port;
  await new Promise<void>((resolve) => {
    const s2 = createServer(() => {});
    s2.on("error", (e) => {
      const err = e as unknown as NetErr;
      console.log("inuse", err.code, err.errno, err.syscall, err.address, err.port === port,
        err.message !== undefined && err.message.startsWith("listen EADDRINUSE: address already in use "));
      s1.close();
      resolve();
    });
    s2.listen(port, "127.0.0.1");
  });

  await new Promise<void>((resolve) => {
    const c = connect(9, "no-such-host-tsn.invalid");
    c.on("error", (e) => {
      const err = e as unknown as NetErr;
      console.log("notfound", err.code, JSON.stringify(err.message), err.errno, err.syscall, err.hostname);
      resolve();
    });
  });
}

main();
