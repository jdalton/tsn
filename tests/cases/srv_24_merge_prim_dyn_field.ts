// One object seen through two types whose same-named field is `string` in one and `unknown` in the other
type Note = { worker: string; endedAt: string; text: string };
type Under = { style?: string; note?: { worker: string; endedAt: unknown; text: string } | null };
function frameTime(v: unknown): string {
  return typeof v === "string" ? v.slice(0, 10) : typeof v === "number" ? new Date(v).toISOString().slice(0, 10) : "?";
}
function render(u: Under): string {
  if (!u.note) return "(no note)";
  return `${String(u.note.worker)} ${frameTime(u.note.endedAt)} ${u.note.text}`;
}
function build(input: { note?: Note | null; style?: string }): Under {
  const under: Under = { style: input.style };
  if (input.note) under.note = input.note;
  return under;
}
const n: Note = { worker: "w1", endedAt: "2026-12-06T10:00:00Z", text: "done" };
const u = build({ note: n, style: "plain" });
console.log(render(u), render(build({})));
console.log(u.note === n, JSON.stringify(u));
n.endedAt = "2027-01-01T00:00:00Z";
console.log(render(u), n.endedAt.length);
if (u.note) u.note.endedAt = 1700000000000;
console.log(render(u), JSON.stringify(n));
