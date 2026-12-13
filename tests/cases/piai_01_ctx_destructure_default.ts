// A destructuring parameter with a default (`({ keep } = {}) => …`) in an object literal returned from an async function:
// its type comes from the declared Promise<{ release: (options?: { keep?: boolean }) => void }> (pi's openai-codex-responses.ts acquireWebSocket).
interface Entry { busy: boolean; uses: number }

async function acquire(cached: Entry | undefined, log: string[]): Promise<{
  entry: Entry;
  reused: boolean;
  release: (options?: { keep?: boolean }) => void;
}> {
  if (cached) {
    if (!cached.busy) {
      cached.busy = true;
      return {
        entry: cached,
        reused: true,
        release: ({ keep } = {}) => {
          if (!keep) { log.push("close reused"); return; }
          cached.busy = false;
          log.push("keep reused");
        },
      };
    }
  }
  const entry: Entry = { busy: true, uses: 0 };
  return {
    entry,
    reused: false,
    release: ({ keep } = {}) => {
      entry.uses++;
      log.push(keep ? "keep new" : "close new");
    },
  };
}

async function main(): Promise<void> {
  const log: string[] = [];
  const a = await acquire(undefined, log);
  a.release({ keep: true });
  a.release();
  const b = await acquire({ busy: false, uses: 3 }, log);
  b.release({ keep: true });
  b.release({});
  console.log(a.reused, b.reused, a.entry.uses, b.entry.busy, log.join(", "));
}

// the same through a declared function type (no return context)
const h: (options?: { keep?: boolean; label?: string }) => string = ({ keep, label = "none" } = {}) => `${keep}:${label}`;
main().then(() => console.log(h(), h({ keep: true }), h({ label: "x" })));

// elements with a default value that the initializer lacks (padded): no context, and with a context
function g({ a, b = 2 } = { a: 1 }) { return a + b; }
const k: (o?: { n?: number; m?: number }) => number = ({ n = 5, m = 7 } = {}) => n * m;
console.log(g(), g({ a: 10, b: 1 }), k(), k({ n: 2 }));
