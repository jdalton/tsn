// openai client.ts `new Errors.APIConnectionError({ message })` (import * as Errors): a class written through a module namespace
// is that class itself, even when it has a subclass whose constructor takes other parameters.
export class BaseErr extends Error {
  code: number;
  constructor(message: string, code: number) { super(message); this.code = code; }
}
export class ConnErr extends BaseErr {
  constructor({ message }: { message?: string | undefined }) { super(message || "Connection error.", 1); }
}
export class TimeoutErr extends ConnErr {
  constructor({ message }: { message?: string } = {}) { super({ message: message ?? "Request timed out." }); }
}
