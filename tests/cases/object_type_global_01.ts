// The `Object` type (any non-nullish value) as a field type, as in @anthropic-ai/sdk's APIError<TError extends Object | undefined>.
class ApiErr<TError extends Object | undefined = Object | undefined> extends Error {
  readonly error: TError;
  constructor(message: string, error: TError) {
    super(message);
    this.error = error;
  }
}

function make(body: string): ApiErr {
  return new ApiErr("bad", JSON.parse(body) as Object | undefined);
}

const e = make('{"error":{"details":{"error_code":"x1"}},"n":3}');
const b = e.error as { error?: { details?: { error_code?: unknown } } } | undefined;
console.log(b?.error?.details?.error_code);
const f = new ApiErr("none", undefined);
console.log(f.error === undefined, typeof e.error);
let o: Object = 5;
console.log(typeof o, String(o));
o = "s";
console.log(o.toString());
