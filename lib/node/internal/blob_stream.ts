// Blob.prototype.stream's web stream (internal/blob.ts __setBlobStream): one chunk per part, as Node's data sources.
// Loaded on demand (src/nodelib.rs ON_DEMAND `stream`) and by internal/fetch.ts and stream/web.ts.
import { Uint8Array } from "./bytes.ts";
import { createReadableStream, controllerEnqueue, controllerClose } from "./webstreams.ts";
import { __setBlobStream } from "./blob.ts";

__setBlobStream((parts: Uint8Array[]): unknown => {
  let at = 0;
  return createReadableStream(() => undefined, (c: object) => {
    while (at < parts.length && parts[at].length === 0) at++;
    if (at < parts.length) controllerEnqueue(c, parts[at++].slice());
    else controllerClose(c);
    return Promise.resolve(undefined);
  }, undefined, 0, undefined, true);
});
export function blobStreamInstalled(): boolean {
  return true;
}
