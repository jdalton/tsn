// Classes hung on a class through namespace merging (`Beta.Messages = Messages` with `declare namespace Beta { export { Messages } }`),
// and class-valued static fields (`static APIError = APIError`), as @anthropic-ai/sdk's client and resources do.
class AnthropicError extends Error {}
class APIError extends AnthropicError {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
class BadRequestError extends APIError {}

class Messages {
  hello(): string {
    return "messages";
  }
}
class Batches {}

export class Beta {
  messages: Messages = new Messages();
  static APIError = APIError;
  static BadRequestError = BadRequestError;
}
Beta.Messages = Messages;
Beta.Batches = Batches;
export declare namespace Beta {
  export { Messages as Messages, Batches as Batches };
}

function fail(): never {
  throw new BadRequestError(400, "bad");
}
try {
  fail();
} catch (e) {
  console.log(e instanceof Beta.APIError, e instanceof Beta.BadRequestError, e instanceof Error);
  if (e instanceof Beta.APIError) console.log(e.status, e.message);
}
const m = new Beta.Messages();
console.log(m.hello(), new Beta().messages.hello(), Beta.Batches === Batches);
