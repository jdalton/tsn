// `const err = current as { code?: unknown; message?: unknown; cause?: unknown }` (current: unknown) only probes keys: the value
// stays whatever it was (an Error, a class instance, a plain object), read member by member (openai's isUndiciDispatcherVersionMismatchError).
type ErrorLikeWithCause = {
  code?: unknown;
  message?: unknown;
  cause?: unknown;
};
function isMismatch(error: unknown): boolean {
  let current = error;
  for (let i = 0; i < 8 && current && typeof current === "object"; i++) {
    const err = current as ErrorLikeWithCause;
    if (err.code === "UND_ERR_INVALID_ARG" && typeof err.message === "string" && err.message.includes("invalid onRequestStart")) {
      return true;
    }
    current = err.cause;
  }
  return false;
}
class CodedError extends Error {
  code: string;
  constructor(msg: string, code: string) {
    super(msg);
    this.code = code;
  }
}
const deep = new TypeError("fetch failed", { cause: new CodedError("invalid onRequestStart method", "UND_ERR_INVALID_ARG") });
console.log(isMismatch(deep));
console.log(isMismatch(new Error("x", { cause: new Error("y") })));
console.log(isMismatch({ code: "UND_ERR_INVALID_ARG", message: "invalid onRequestStart method" }));
console.log(isMismatch({ cause: { cause: { code: "UND_ERR_INVALID_ARG", message: "invalid onRequestStart method!" } } }));
console.log(isMismatch(3), isMismatch(null), isMismatch("s"));
