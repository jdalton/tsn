// Node's sea module (node:sea, single-executable applications; lib/sea.js). A program compiled by tsn is a single executable:
// the executable is the application, as in a Node SEA, so isSea() is true (the same answer as v1's lib/node/sea.ts). tsn
// binaries embed no SEA assets, so every asset lookup fails the way Node's does for a key the blob does not hold.
import { invalidArgType, codedError } from "./internal/errors.ts";

export function isSea(): boolean {
  return true;
}
function notFound(key: unknown): never {
  if (typeof key !== "string") throw invalidArgType("key", "string", key);
  throw codedError("ERR_SINGLE_EXECUTABLE_APPLICATION_ASSET_NOT_FOUND", `Cannot find asset ${key} for the single executable application`);
}
export function getRawAsset(key: string): ArrayBuffer {
  return notFound(key);
}
export function getAsset(key: string, encoding?: string): ArrayBuffer | string {
  return notFound(key);
}
export function getAssetAsBlob(key: string, options?: unknown): never {
  return notFound(key);
}
export function getAssetKeys(): string[] {
  return [];
}
