import { parentPort } from "node:worker_threads";
import { RESPONSE_TYPE, loadCount, resizeInProcess, type ResizeOptions, type ResizeResponse } from "./core.ts";

interface Request {
  inputBytes: Uint8Array;
  mimeType: string;
  options?: ResizeOptions;
}

function isRequest(value: unknown): value is Request {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return record.inputBytes instanceof Uint8Array && typeof record.mimeType === "string";
}

const port = parentPort;
if (!port) {
  throw new Error("resize worker requires parentPort");
}

port.once("message", (message: unknown) => {
  if (isRequest(message) && message.mimeType === "crash/now") {
    throw new TypeError(`worker crashed after ${loadCount()} load`);
  }
  void (async () => {
    try {
      if (!isRequest(message)) throw new Error("Invalid request");
      const result = await resizeInProcess(message.inputBytes, message.mimeType, message.options);
      const response: ResizeResponse = { type: RESPONSE_TYPE, result };
      port.postMessage(response);
    } catch (error) {
      const response: ResizeResponse = { type: RESPONSE_TYPE, error: error instanceof Error ? error.message : String(error) };
      port.postMessage(response);
    }
  })();
});
