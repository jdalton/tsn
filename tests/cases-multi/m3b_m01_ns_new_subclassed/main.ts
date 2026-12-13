import * as Errors from "./lib.ts";
function fail(kind: number): never {
  if (kind === 0) throw new Errors.ConnErr({ message: "body could not be read" });
  if (kind === 1) throw new Errors.TimeoutErr();
  throw new Errors.BaseErr("plain", 7);
}
for (const k of [0, 1, 2]) {
  try {
    fail(k);
  } catch (e) {
    const err = e as Errors.BaseErr;
    console.log(err.constructor.name, err.message, err.code, e instanceof Errors.ConnErr, e instanceof Errors.TimeoutErr);
  }
}
