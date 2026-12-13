type Deps = {
  isDormant?: (rootId: string) => boolean;
  recordEvent: (name: string, attrs: Record<string, unknown>, status: "ok" | "error") => void;
  now?: () => number;
  count: (k: string) => number;
};
let renewer: Deps | null = null;
function note(agentId: string | null, code: string): string | null {
  renewer?.recordEvent("refused", { ...(agentId ? { agentId } : {}), outcome: "recheck", refusal_code: code }, "ok");
  return renewer ? "noted" : null;
}
console.log(note("a1", "x"));
const seen: string[] = [];
renewer = { count: (k) => k.length, recordEvent: (name, attrs, status) => { seen.push(`${name} ${JSON.stringify(attrs)} ${status}`); } };
console.log(note("a2", "y"), note(null, "z"));
console.log(seen.join("\n"));
const r2: Deps | null = Math.random() < 2 ? renewer : null;
console.log(r2?.count("abcd"), r2?.now?.());
