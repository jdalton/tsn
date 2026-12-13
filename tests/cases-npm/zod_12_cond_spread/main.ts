import { z } from "zod";

// literal of schemas; the chosen branch's keys are added in order.
const flatError = <Code extends string, Retryable extends boolean>(id: string, code: Code, retryable: Retryable, includeRetryAfter = false) =>
  z.strictObject({
    code: z.literal(code),
    message: z.string().min(1),
    retryable: z.literal(retryable),
    ...(includeRetryAfter ? { retryAfterMs: z.int().positive().max(300_000) } : {}),
  }).meta({ id });

const A = flatError("A", "UPLOAD_INVALID", false);
const B = flatError("B", "UPLOAD_LIMITED", true, true);
for (const t of [
  '{"code":"UPLOAD_INVALID","message":"m","retryable":false}',
  '{"code":"UPLOAD_INVALID","message":"m","retryable":false,"retryAfterMs":5}',
  '{"code":"UPLOAD_LIMITED","message":"m","retryable":true,"retryAfterMs":5}',
  '{"code":"UPLOAD_LIMITED","message":"m","retryable":true}',
]) {
  const a = A.safeParse(JSON.parse(t));
  const b = B.safeParse(JSON.parse(t));
  console.log(a.success ? "ok " + JSON.stringify(a.data) : "err " + JSON.stringify(a.error.issues));
  console.log(b.success ? "ok " + JSON.stringify(b.data) : "err " + JSON.stringify(b.error.issues));
}

// a plain dictionary literal with conditional spreads (not zod)
function headers(beta: string | null, n: number): Record<string, string> {
  return { accept: "json", ...(beta !== null ? { "x-beta": beta, "x-n": String(n) } : {}), ...(n > 1 ? {} : { single: "1" }), tail: "t" };
}
console.log(JSON.stringify(headers("b1", 2)), JSON.stringify(headers(null, 1)));
