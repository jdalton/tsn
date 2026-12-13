/// <reference types="node" />
export {};
// zod v4/core (core.js / util.js): errors made through Error.captureStackTrace(this, ctor) on parse failures
class ZErr extends Error {
  constructor(m: string) {
    super(m);
    Error.captureStackTrace(this, ZErr);
  }
}
try {
  throw new ZErr("bad input");
} catch (e) {
  console.log((e as Error).message, e instanceof ZErr, typeof (e as Error).stack);
}
const o: { stack?: string } = {};
Error.captureStackTrace(o);
console.log(typeof o.stack);
