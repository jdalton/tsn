import { z } from "zod";

// foregroundTurnOrigin.ts `schema.shape.origin.unwrap()`).
const flatError = <Code extends string, Retryable extends boolean>(id: string, code: Code, retryable: Retryable, includeRetryAfter = false) =>
  z.strictObject({
    code: z.literal(code),
    message: z.string().min(1),
    retryable: z.literal(retryable),
    ...(includeRetryAfter ? { retryAfterMs: z.int().positive().max(300_000) } : {}),
  }).meta({ id });

const A = flatError("A", "UPLOAD_INVALID", false);
const B = flatError("B", "UPLOAD_LIMITED", true, true);
console.log(Object.keys(A.shape).join(","), Object.keys(B.shape).join(","));
console.log(JSON.stringify(A.shape.code.safeParse("UPLOAD_INVALID")), JSON.stringify(A.shape.code.safeParse("x").success));
console.log(JSON.stringify(A.shape.retryable.value), JSON.stringify(B.shape.code.value));
const C = z.object({ ...A.shape, extra: z.string() });
console.log(JSON.stringify(C.safeParse({ code: "UPLOAD_INVALID", message: "m", retryable: false, extra: "e" })));

const Body = z.object({ origin: z.object({ kind: z.literal("turn"), id: z.string() }).optional(), n: z.number() });
const originSchema = Body.shape.origin.unwrap();
console.log(JSON.stringify(originSchema.safeParse({ kind: "turn", id: "t1" })), JSON.stringify(originSchema.safeParse(undefined).success));
console.log(A.shape.retryAfterMs === undefined, "retryAfterMs" in A.shape, B.shape.retryAfterMs?.safeParse(5).success, JSON.stringify(B.shape.retryAfterMs?.safeParse(0).error?.issues));
