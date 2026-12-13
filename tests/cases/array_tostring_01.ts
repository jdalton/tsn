// Array.prototype.toString() is join(","): @anthropic-ai/sdk builds the anthropic-beta header with `betas?.toString()`,
// spreading `cond ? { header } : undefined` into a dictionary.
function header(betas?: string[]): Record<string, string> {
  return { ...(betas?.toString() != null ? { "anthropic-beta": betas?.toString() } : undefined) };
}
console.log(JSON.stringify(header(["a-1", "b-2"])), JSON.stringify(header()), JSON.stringify(header([])));
console.log([1, 2.5, -0].toString(), [true, false].toString(), [[1, 2], [3]].toString());
console.log(["x", undefined, null, "y"].toString(), [...(["p"] as string[]), "q"].toString());
const extra = (Math.random() > 2 ? { b: "2" } : undefined) as Record<string, string> | undefined;
const merged: Record<string, string> = { ...extra };
console.log(JSON.stringify(merged));
