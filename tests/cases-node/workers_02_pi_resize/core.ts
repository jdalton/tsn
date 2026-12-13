// Shared by the main program and the worker: each gets its own copy of this module's state.
let loads = 0;
loads++;

export interface ResizeOptions {
  maxWidth?: number;
  quality?: number;
}

export interface Resized {
  data: string;
  mimeType: string;
  width: number;
  wasResized: boolean;
}

export const RESPONSE_TYPE = "test:resize-response";

export type ResizeResponse = { type: typeof RESPONSE_TYPE; result: Resized | null } | { type: typeof RESPONSE_TYPE; error: string };

export function loadCount(): number {
  return loads;
}

export async function resizeInProcess(bytes: Uint8Array, mimeType: string, options?: ResizeOptions): Promise<Resized | null> {
  await Promise.resolve();
  if (!mimeType.startsWith("image/")) throw new Error(`unsupported type ${mimeType} (loads ${loads})`);
  if (bytes.length === 0) return null;
  const width = Math.min(options?.maxWidth ?? 2000, bytes.length);
  return { data: Buffer.from(bytes.subarray(0, width)).toString("base64"), mimeType, width, wasResized: width < bytes.length };
}

export function describe(r: Resized): string {
  return `${r.mimeType} ${r.width} ${r.data} ${r.wasResized}`;
}
