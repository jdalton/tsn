// Array.isArray on `readonly R[] | null | undefined` where R has an index signature (stored as a dictionary of dynamic values):
interface Reactor { name: string; [key: string]: unknown }
interface Reaction {
  emoji: string;
  count: number;
  reactors?: Reactor[];
  [key: string]: unknown;
}
function group(reaction: Reaction | null | undefined): string | null {
  if (!reaction || typeof reaction !== "object") return null;
  const emoji = typeof reaction.emoji === "string" ? reaction.emoji.trim() : "";
  const names = (Array.isArray(reaction.reactors) ? reaction.reactors : []).map((r) => String(r.name)).filter((n) => n.length > 0);
  const count = Math.max(typeof reaction.count === "number" ? reaction.count : 0, names.length);
  if (!emoji || count < 1) return null;
  return count === 1 && names.length > 0 ? `${emoji} ${names[0]}` : `${emoji} ${count}`;
}
function line(reactions: readonly Reaction[] | null | undefined): string {
  if (!Array.isArray(reactions)) return "";
  const groups = reactions.flatMap((reaction) => {
    const g = group(reaction);
    return g ? [g] : [];
  });
  return groups.length === 0 ? "" : "reactions: " + groups.join(" · ");
}
interface Status { state: string; reactions?: readonly Reaction[] | null }
function under(input: { status?: Status | null }): string[] {
  const out: string[] = [];
  const s = input.status;
  if (s && Array.isArray(s.reactions)) {
    const groups = s.reactions.flatMap((reaction: Reaction | null | undefined) => {
      if (!reaction || typeof reaction !== "object" || typeof reaction.emoji !== "string") return [];
      const reactors = Array.isArray(reaction.reactors) ? reaction.reactors : [];
      return [`${reaction.emoji}×${Math.max(reaction.count, reactors.length)}`];
    });
    out.push(groups.join(","));
  }
  return out;
}
const rs: Reaction[] = JSON.parse('[{"emoji":"👍","count":3,"reactors":[{"name":"ann"}]},{"emoji":"✅","count":1,"reactors":[{"name":"bo"}]},{"emoji":"","count":2}]');
console.log(line(rs));
console.log(line(null), JSON.stringify(line(undefined)));
console.log(JSON.stringify(under({ status: { state: "open", reactions: rs } })), JSON.stringify(under({ status: { state: "x" } })));
