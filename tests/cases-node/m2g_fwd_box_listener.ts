// A closure created before the const it captures (`cleanup` uses `onAbort`, declared later), inside the try block of an async IIFE
// in a Promise executor, with the later const passed to AbortSignal listener methods and the closures used from event callbacks
// (pi's coding-agent grep.ts tool): the forward box must exist at the try block's head (gcc: b_onAbort undeclared).
import { EventEmitter } from "node:events";

async function check(p: string): Promise<boolean> {
  await Promise.resolve();
  if (p === "bad") throw new Error("no");
  return p.length > 2;
}

function run(p: string, signal?: AbortSignal): Promise<string> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error("aborted"));
      return;
    }
    let settled = false;
    const settle = (fn: () => void) => {
      if (!settled) {
        settled = true;
        fn();
      }
    };
    (async () => {
      try {
        const base = await check("root");
        if (!base) {
          settle(() => reject(new Error("no base")));
          return;
        }
        let isDir: boolean;
        try {
          isDir = await check(p);
        } catch {
          settle(() => reject(new Error(`missing: ${p}`)));
          return;
        }
        const child = new EventEmitter();
        const log: string[] = [String(isDir)];
        let aborted = false;
        const cleanup = () => {
          log.push("cleanup");
          signal?.removeEventListener("abort", onAbort);
        };
        const stop = () => {
          log.push("stop");
        };
        const onAbort = () => {
          aborted = true;
          stop();
        };
        signal?.addEventListener("abort", onAbort, { once: true });
        child.on("close", (code: number) => {
          cleanup();
          if (aborted) {
            settle(() => reject(new Error("aborted late")));
            return;
          }
          settle(() => resolve(log.join(",") + " code " + code));
        });
        child.emit("close", 0);
      } catch (err) {
        settle(() => reject(err as Error));
      }
    })();
  });
}

const ac = new AbortController();
run("src", ac.signal)
  .then((s) => { console.log(s); return run("bad"); })
  .catch((e: Error) => { console.log("E", e.message); return run("x", ac.signal); })
  .then((s) => console.log(s))
  .catch((e: Error) => console.log("E2", e.message));
