// Detecting whether running on Bun (pi's config.ts, openai-codex-responses.ts): the compiled program is not Bun,
// these conditions are false at compile time, so the branch that only runs on Bun (which contains constructs that can't compile) is not generated.
export const isBunRuntime = !!process.versions.bun;
function pick(): string {
  if (typeof process !== "undefined" && process.versions?.bun) {
    const W = class extends WebSocket {};
    return String(W);
  }
  if (typeof process.versions.deno === "string") return "deno";
  return "node";
}
console.log(isBunRuntime, pick(), process.versions.bun ? "bun" : "not-bun", typeof process.versions.bun);
