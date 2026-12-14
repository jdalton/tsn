// Node's internal errors (lib/internal/errors.js) for the v2 built-in modules: the error classes Node throws for invalid
// arguments, with the same message, name, `code`, and stack header (`TypeError [ERR_X]: message`).
declare function __tsn2_err_code_header(e: Error, code: string): void;
declare function __tsn2_inspect_call(v: unknown, options: unknown, depth: unknown, colors: unknown): string;

// determineSpecificType (lib/internal/errors.js): how a received value is described
export function describeReceived(value: unknown): string {
  if (value === null) return "Received null";
  if (value === undefined) return "Received undefined";
  return "Received " + determineSpecificType(value);
}

function determineSpecificType(value: unknown): string {
  const t = typeof value;
  if (t === "bigint") return `type bigint (${String(value)}n)`;
  if (t === "number") {
    const n = value as number;
    if (n === 0) return 1 / n === -Infinity ? "type number (-0)" : "type number (0)";
    if (n !== n) return "type number (NaN)";
    if (n === Infinity) return "type number (Infinity)";
    if (n === -Infinity) return "type number (-Infinity)";
    return `type number (${n})`;
  }
  if (t === "boolean") return value ? "type boolean (true)" : "type boolean (false)";
  if (t === "symbol") return `type symbol (${String(value)})`;
  if (t === "function") return `function ${(value as Function).name}`;
  if (t === "object") {
    const name = (value as { constructor?: { name?: unknown } | null }).constructor?.name;
    if (typeof name === "string" && name !== "") return `an instance of ${name}`;
    return __tsn2_inspect_call(value, { depth: -1 }, undefined, undefined);
  }
  let s = value as string;
  if (s.length > 28) s = s.slice(0, 25) + "...";
  if (s.indexOf("'") === -1) return `type string ('${s}')`;
  return `type string (${JSON.stringify(s)})`;
}

function withCode<E extends Error>(e: E, code: string): E {
  (e as unknown as { code: string }).code = code;
  __tsn2_err_code_header(e, code);
  return e;
}

// ERR_INVALID_ARG_TYPE with one expected type name ("string", "object", ...)
export function invalidArgType(name: string, expected: string, actual: unknown): TypeError {
  const what = name.endsWith(" argument") ? name : (name.indexOf(".") === -1 ? `"${name}" argument` : `"${name}" property`);
  return withCode(new TypeError(`The ${what} must be of type ${expected}. ${describeReceived(actual)}`), "ERR_INVALID_ARG_TYPE");
}

// ERR_INVALID_ARG_VALUE
export function invalidArgValue(name: string, value: unknown, reason: string = "is invalid"): TypeError {
  const kind = name.indexOf(".") === -1 ? "argument" : "property";
  return withCode(new TypeError(`The ${kind} '${name}' ${reason}. Received ${inspectShort(value)}`), "ERR_INVALID_ARG_VALUE");
}

// ERR_OUT_OF_RANGE
export function outOfRange(name: string, range: string, value: unknown): RangeError {
  return withCode(new RangeError(`The value of "${name}" is out of range. It must be ${range}. Received ${inspectShort(value)}`), "ERR_OUT_OF_RANGE");
}

// a generic Node error with a code (message as given)
export function codedError(code: string, message: string): Error {
  return withCode(new Error(message), code);
}
export function codedTypeError(code: string, message: string): TypeError {
  return withCode(new TypeError(message), code);
}

function inspectShort(v: unknown): string {
  if (typeof v === "string") return v.indexOf("'") === -1 ? `'${v}'` : JSON.stringify(v);
  return String(v);
}
export function codedRangeError(code: string, message: string): RangeError {
  return withCode(new RangeError(message), code);
}

// Node's AbortError (internal/errors.js) for the modules that take a signal: name "AbortError", code "ABORT_ERR", the signal's
// reason as `cause` (Node passes { cause: signal.reason }, so the property exists even when the reason is undefined)
export class AbortError extends Error {
  code: string = "ABORT_ERR";
  constructor(message?: string, cause?: unknown) {
    super(message ?? "The operation was aborted");
    this.name = "AbortError";
    if (arguments.length > 1) Object.defineProperty(this, "cause", { value: cause, writable: true, configurable: true, enumerable: false });
  }
}
// validateAbortSignal (internal/validators.js): undefined, or an object with `aborted`
export function validateAbortSignal(signal: unknown, name: string): void {
  if (signal !== undefined && (signal === null || typeof signal !== "object" || !("aborted" in (signal as object))))
    throw invalidArgInstance(name, "AbortSignal", signal);
}
// ERR_INVALID_ARG_TYPE with one expected class ("must be an instance of X")
export function invalidArgInstance(name: string, cls: string, actual: unknown): TypeError {
  const what = name.indexOf(".") === -1 ? `"${name}" argument` : `"${name}" property`;
  return withCode(new TypeError(`The ${what} must be an instance of ${cls}. ${describeReceived(actual)}`), "ERR_INVALID_ARG_TYPE");
}
