// e.cause narrowed to Error via instanceof, then reading its members (mini-agent's way of printing the fetch failure reason).
// (new Error(msg, { cause }) is not supported yet; here a subclass that declares its own cause is used)
class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

class WrapError extends Error {
  cause: unknown;
  constructor(message: string, cause: unknown) {
    super(message);
    this.cause = cause;
  }
}

function describe(e: unknown): string {
  if (e instanceof Error) {
    const cause = e.cause instanceof Error ? `（${e.cause.message}）` : "";
    const status = e.cause instanceof HttpError ? ` [${e.cause.status}]` : "";
    return `${e.message}${cause}${status}`;
  }
  return String(e);
}

console.log(describe(new Error("plain")));
console.log(describe(new WrapError("outer", new Error("inner"))));
console.log(describe(new WrapError("t", new HttpError(502, "bad gateway"))));
console.log(describe(new WrapError("str cause", "just text")));
console.log(describe(new WrapError("no cause", undefined)));
console.log(describe("not an error"));
