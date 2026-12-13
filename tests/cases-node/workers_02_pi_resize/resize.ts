import { Worker } from "node:worker_threads";
import { RESPONSE_TYPE, type Resized, type ResizeOptions, type ResizeResponse } from "./core.ts";

function isResponse(value: unknown): value is ResizeResponse {
  return value !== null && typeof value === "object" && "type" in value && value.type === RESPONSE_TYPE;
}

export function startWorker(spec: string | URL): Worker {
  return new Worker(spec);
}

async function runInWorker(spec: string | URL, input: Uint8Array, mimeType: string, options?: ResizeOptions): Promise<Resized | null> {
  const worker = startWorker(spec);
  try {
    const bytes = new Uint8Array(input);
    return await new Promise<Resized | null>((resolve, reject) => {
      let settled = false;
      worker.on("message", (message: unknown) => {
        if (!isResponse(message)) return;
        settled = true;
        if ("error" in message) reject(new Error(message.error));
        else resolve(message.result);
      });
      worker.once("error", (e) => {
        if (settled) return;
        settled = true;
        reject(e);
      });
      worker.once("exit", (code) => {
        if (!settled) {
          settled = true;
          reject(new Error(`worker exited with code ${code}`));
        }
      });
      worker.postMessage({ inputBytes: bytes, mimeType, options }, [bytes.buffer]);
    });
  } finally {
    await worker.terminate().catch(() => undefined);
  }
}

export async function resizeInWorker(input: Uint8Array, mimeType: string, options?: ResizeOptions): Promise<Resized | null> {
  const isTs = import.meta.url.endsWith(".ts");
  const url = new URL(isTs ? "./resize-worker.ts" : "./resize-worker.js", import.meta.url);
  return await runInWorker(url, input, mimeType, options);
}
