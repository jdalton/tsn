// agentContextView/piRequestRestore.ts `[...(c ? [{ kind: "thinking", text }] : []), ...parts, ...calls]`).
type State = { pending: Set<string>; inFlight: boolean };
const states = new Map<string, State>();
states.set("a", { pending: new Set(["e1", "e2"]), inFlight: false });
function pendingIds(agentId: string): string[] {
  return [...(states.get(agentId)?.pending ?? [])];
}
console.log(JSON.stringify(pendingIds("a")), JSON.stringify(pendingIds("b")));
const tags = new Map<string, Set<string>>([["k", new Set(["b", "a"])]]);
tags.get("k")?.add("c");
console.log(JSON.stringify(["first", ...(tags.get("k") ?? []), "last"]), JSON.stringify(["x", ...(tags.get("none") ?? [])]));
