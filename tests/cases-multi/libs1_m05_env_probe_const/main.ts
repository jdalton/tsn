// A const that probes the runtime environment (es-toolkit's style): chosen at compile time between globalThis / a built-in class
import { globalThis } from './globalThis.ts';
import { DOMException } from './DOMException.ts';

class AbortError extends DOMException {
  constructor(message = 'The operation was aborted') {
    super(message, 'AbortError');
  }
}

function isBuffer(x: unknown): boolean {
  // @ts-ignore
  return typeof globalThis.Buffer !== 'undefined' && globalThis.Buffer.isBuffer(x);
}

const e = new AbortError();
console.log(e.name, e.message, e instanceof Error);
console.log(isBuffer(Buffer.from("ab")), isBuffer("ab"), isBuffer(new Uint8Array(2)));
try {
  throw new AbortError("stop");
} catch (err) {
  console.log((err as Error).message, (err as Error).name);
}
