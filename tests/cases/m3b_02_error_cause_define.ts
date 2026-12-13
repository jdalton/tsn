// openai client.ts `_makeUserAbortError`: Object.defineProperty(error, 'cause', { value, writable: true, configurable: true }) on an
// instance of an Error subclass: the cause reads back and can be redefined.
class APIError extends Error {
  status: number | undefined;
  constructor(message: string) { super(message); this.status = undefined; }
}
class UserAbortError extends APIError {
  constructor() { super("Request was aborted."); }
}
function makeAbortError(reason: unknown): UserAbortError {
  const error = new UserAbortError();
  Object.defineProperty(error, "cause", { value: reason, writable: true, configurable: true });
  return error;
}
const e1 = makeAbortError("timeout");
console.log(e1.message, e1.cause, e1.status);
const e2 = makeAbortError(new Error("inner"));
console.log((e2.cause as Error).message, e2 instanceof UserAbortError, e2 instanceof APIError);
const e3 = makeAbortError(undefined);
console.log(e3.cause === undefined);
Object.defineProperty(e3, "cause", { value: 42, writable: true, configurable: true });
console.log(e3.cause);
