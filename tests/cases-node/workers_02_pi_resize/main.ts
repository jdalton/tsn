// The shape of pi's image-resize: the Worker URL is computed from import.meta.url and passed down through parameters,
// the worker imports a module the main program also uses, the reply is checked with a type guard, the worker is terminated
// in finally; uncaught errors in the worker, a missing worker file, and a bad path.
import { resizeInWorker, startWorker } from "./resize.ts";
import { describe, loadCount } from "./core.ts";

async function main(): Promise<void> {
  console.log("main loads core", loadCount());
  const r1 = await resizeInWorker(new Uint8Array([10, 20, 30]), "image/png", { maxWidth: 2 });
  console.log("r1", r1 === null ? "null" : describe(r1));
  const r2 = await resizeInWorker(new Uint8Array([]), "image/png");
  console.log("r2", r2 === null ? "null" : describe(r2));
  try {
    await resizeInWorker(new Uint8Array([1]), "text/plain");
  } catch (e) {
    console.log("r3 rejected:", (e as Error).message);
  }
  try {
    await resizeInWorker(new Uint8Array([1]), "crash/now");
  } catch (e) {
    const err = e as Error;
    console.log("r4 rejected:", err.name, err.message, err instanceof TypeError);
  }
  await new Promise<void>((resolve) => {
    const w = startWorker(new URL("./missing-worker.ts", import.meta.url));
    w.on("error", (e: Error) => console.log("missing:", e.message.replace(/'.*\//, "'"), (e as { code?: unknown }).code));
    w.on("exit", (code: number) => {
      console.log("missing exit", code);
      resolve();
    });
  });
  try {
    startWorker("resize-worker.ts");
  } catch (e) {
    console.log("bad path:", (e as Error).name, (e as { code?: unknown }).code, (e as Error).message);
  }
  console.log("main still has core", loadCount());
}

void main();
