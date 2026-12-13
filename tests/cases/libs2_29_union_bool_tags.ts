// An object literal's discriminant field is a boolean computed at runtime (valibot's safeParse: `{ typed: d.typed, success: !d.issues, ... } as SafeParseResult`):
// which member of the union it is is determined by the runtime value
type Result =
  | { readonly typed: true; readonly success: true; readonly output: number; readonly issues: undefined }
  | { readonly typed: true; readonly success: false; readonly output: number; readonly issues: [string, ...string[]] }
  | { readonly typed: false; readonly success: false; readonly output: unknown; readonly issues: [string, ...string[]] };
interface Dataset { typed?: boolean; value: unknown; issues?: [string, ...string[]] }
function run(v: unknown): Dataset {
  if (typeof v === "number") return v > 0 ? { typed: true, value: v } : { typed: true, value: v, issues: ["not positive"] };
  return { value: v, issues: ["not a number"] };
}
function safeParse(v: unknown): Result {
  const d = run(v);
  return {
    typed: d.typed,
    success: !d.issues,
    output: d.value,
    issues: d.issues,
  } as Result;
}
for (const v of [3, -1, "x"]) {
  const r = safeParse(v);
  if (r.success) console.log("ok", r.output + 1);
  else console.log("fail", r.typed, r.issues.join("|"), JSON.stringify(r.output));
}
