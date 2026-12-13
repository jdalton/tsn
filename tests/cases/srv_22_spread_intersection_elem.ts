// threadWindowGap: `[...(shownStart ? [shownStart] : []), ...messages]` with start: Msg & { seq: number }, messages: readonly Msg[]).
interface Msg {
  seq?: number;
  sender?: string | null;
  content?: string | null;
  attachmentCount?: number;
}
interface Window {
  start?: Msg & { seq: number };
  omittedCount: number;
  messages: readonly Msg[];
}
function preview(m: Msg): string[] {
  return Array.from(m.content ?? "");
}
function gap(form: Window): string {
  const { start, messages } = form;
  const seqs = messages.map((m) => Number(m.seq)).filter((s) => Number.isFinite(s) && s > 0);
  const first = seqs.length > 0 ? Math.min(...seqs) : undefined;
  const shownStart = start && (first === undefined || start.seq < first) ? start : undefined;
  if (messages.length === 0) return "none_shown";
  const shown = [...(shownStart ? [shownStart] : []), ...messages];
  if (shown.some((m) => preview(m).length > 10)) return "cut";
  const leftOut = shown.some((m) => (m.attachmentCount ?? 0) > 0) || (form.omittedCount > 0 && first === undefined);
  return (leftOut ? "left_out" : "ok") + " " + shown.length + " " + shown.map((m) => m.seq ?? "-").join(",");
}
console.log(gap({ omittedCount: 0, messages: [] }));
console.log(gap({ start: { seq: 1, content: "hi" }, omittedCount: 2, messages: [{ seq: 5, content: "a" }, { seq: 6, content: "b", attachmentCount: 1 }] }));
console.log(gap({ start: { seq: 9, content: "hi" }, omittedCount: 0, messages: [{ seq: 5, content: "a" }, { content: "b" }] }));
console.log(gap({ start: { seq: 1, content: "a very long first message" }, omittedCount: 0, messages: [{ seq: 5, content: "a" }] }));
