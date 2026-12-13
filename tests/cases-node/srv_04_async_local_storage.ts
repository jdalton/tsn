// await, then, queueMicrotask, process.nextTick, setTimeout / setInterval, nested run, exit, enterWith, and a throwing callback.
import { AsyncLocalStorage } from "node:async_hooks";

interface Span { name: string; depth: number }
const spans = new AsyncLocalStorage<Span>();
const ids = new AsyncLocalStorage<string>();

function cur(): string {
  const s = spans.getStore();
  return s ? `${s.name}@${s.depth}` : "none";
}

function makeSpan(name: string, depth: number): Span {
  return { name: name + "-span", depth };
}

async function step(label: string): Promise<string> {
  const before = cur();
  await new Promise<void>((r) => setTimeout(r, 1));
  return `${label}: ${before} -> ${cur()} id=${ids.getStore() ?? "-"}`;
}

async function withSpan(name: string, depth: number): Promise<string> {
  return spans.run(makeSpan(name, depth), async () => {
    const a = await step(name + ".a");
    const inner = await spans.run(makeSpan(name + ".inner", depth + 1), () => step(name + ".b"));
    const c = await step(name + ".c");
    return [a, inner, c].join(" | ");
  });
}

async function main(): Promise<void> {
  console.log("top", cur());
  const results = await Promise.all([withSpan("x", 1), ids.run("req-7", () => withSpan("y", 1))]);
  for (const r of results) console.log(r);
  console.log("after", cur(), ids.getStore() ?? "-");

  spans.run(makeSpan("cb", 0), () => {
    queueMicrotask(() => console.log("microtask", cur()));
    process.nextTick(() => console.log("tick", cur()));
    setTimeout(() => console.log("timeout", cur()), 2);
    Promise.resolve(1).then(() => console.log("then", cur()));
    let n = 0;
    const iv = setInterval(() => {
      n++;
      if (n === 2) {
        clearInterval(iv);
        console.log("interval", n, cur());
      }
    }, 1);
    spans.exit(() => console.log("exit", cur()));
  });
  console.log("sync after run", cur());

  try {
    spans.run(makeSpan("boom", 9), () => {
      throw new Error("bad " + cur());
    });
  } catch (e) {
    console.log("caught", (e as Error).message, "now", cur());
  }

  await new Promise<void>((r) => setTimeout(r, 10));
  await ids.run("outer", async () => {
    ids.enterWith("entered");
    await null;
    console.log("enterWith", ids.getStore());
  });
  console.log("end", ids.getStore() ?? "-", spans.name === "");
}

main();

// trace-client activeSpan.ts: generic wrappers around run / exit
const active = new AsyncLocalStorage<Span>();
function withActiveSpan<T>(span: Span, work: () => T): T {
  return active.run(span, work);
}
function withoutActiveSpan<T>(work: () => T): T {
  return active.exit(work);
}
function activeName(): string {
  return active.getStore()?.name ?? "null";
}
const n1 = withActiveSpan({ name: "outer", depth: 0 }, () => withoutActiveSpan(() => activeName()) + "/" + activeName());
console.log("generic", n1, activeName());
withActiveSpan({ name: "async", depth: 1 }, async () => {
  await null;
  console.log("generic async", activeName());
});
