// Testing generic unions with multiple type parameters: Result<T, E> wraps parsing and conversion, then chains map/flatMap and aggregates.
type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

function success<T, E>(value: T): Result<T, E> {
  return { ok: true, value };
}

function failure<T, E>(error: E): Result<T, E> {
  return { ok: false, error };
}

function mapResult<T, U, E>(result: Result<T, E>, fn: (value: T) => U): Result<U, E> {
  if (!result.ok) return { ok: false, error: result.error };
  return { ok: true, value: fn(result.value) };
}

function flatMapResult<T, U, E>(result: Result<T, E>, fn: (value: T) => Result<U, E>): Result<U, E> {
  if (!result.ok) return { ok: false, error: result.error };
  return fn(result.value);
}

function unwrapOr<T, E>(result: Result<T, E>, fallback: T): T {
  return result.ok ? result.value : fallback;
}

function parseCount(text: string): Result<number, string> {
  if (text.length === 0) return failure<number, string>("empty");
  let value = 0;
  for (let i = 0; i < text.length; i++) {
    const digit = text.charCodeAt(i) - 48;
    if (digit < 0 || digit > 9) return failure<number, string>("bad:" + text);
    value = value * 10 + digit;
  }
  return success<number, string>(value);
}

function doubleSmall(value: number): Result<number, string> {
  if (value > 500) return failure<number, string>("too-big:" + value);
  return success<number, string>(value * 2);
}

const inputs: string[] = ["12", "0", "345", "oops", "", "77", "999", "10x", "250"];
let sum = 0;
let errors = 0;
let biggest = -1;
for (const input of inputs) {
  const parsed = parseCount(input);
  const doubled = flatMapResult(parsed, doubleSmall);
  const mapped = mapResult(doubled, (value) => value + 1);
  if (mapped.ok) {
    sum += mapped.value;
    if (mapped.value > biggest) biggest = mapped.value;
  } else {
    errors++;
  }
  console.log("input", input, "ok", mapped.ok, "value", unwrapOr(mapped, -1));
}
const empty: Result<number, string> = failure<number, string>("missing");
console.log("sum", sum, "errors", errors, "biggest", biggest, "fallback", unwrapOr(empty, 7));
console.log("nested", mapResult(success<number, string>(21), (n) => n * 2).ok);
