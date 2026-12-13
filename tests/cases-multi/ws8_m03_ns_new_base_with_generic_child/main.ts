// `new ns.BaseError(msg)` through a namespace import, where BaseError has descendants with other constructor parameter lists
// (openai's `throw new Errors.OpenAIError(...)` next to APIError / APIConnectionTimeoutError): the value is a class record that
// could be a descendant at run time; a descendant whose constructor does not take these arguments stops explicitly in its own
// branch, the base is constructed normally (master: "not supported" at compile time).
import * as Errors from "./err.ts";
function fail(m: string): never {
  throw new Errors.BaseError(m);
}
try {
  fail("boom");
} catch (e) {
  console.log((e as Error).message, e instanceof Errors.BaseError, e instanceof Errors.StatusError);
}
const s = new Errors.StatusError(404, "missing");
console.log(s.message, s.status);
const t = new Errors.TimeoutError();
console.log(t.message, t.status, t instanceof Errors.BaseError);
