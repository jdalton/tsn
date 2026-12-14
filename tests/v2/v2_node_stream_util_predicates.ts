// tsn-env: NODE_NO_DEPRECATION=1
// The v2 runner invokes Node with --no-warnings. Compare predicate results on both sides.
import stream, { PassThrough } from "node:stream";
import util, { isArray } from "node:util";
// Node exposes this before the corresponding @types/node declaration.
const isDestroyed = (stream as any).isDestroyed;

const s = new PassThrough();
console.log(isDestroyed(s), (stream as any).isDestroyed(s));
s.destroy();
console.log(isDestroyed(s), (stream as any).isDestroyed(s));
console.log(isDestroyed({} as any), isDestroyed(null as any));
console.log(isArray([]), util.isArray({}), isArray(new Uint8Array(1)));
