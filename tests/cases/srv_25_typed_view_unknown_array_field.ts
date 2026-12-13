// One message object seen through a typed view (source_tasks: Task[]) and a projection view (source_tasks: readonly unknown[] | null),
// agentMessageTaskFrames(target, message.source_tasks, …)).
interface Task { number: number; status: string; assignee_name?: string | null }
interface Msg { id: string; channel: string; source_tasks?: Task[] }
interface ProjMsg { id?: string; channel?: string; source_tasks?: readonly unknown[] | null }
function project(ms: readonly ProjMsg[]): string {
  return ms.map((m) => `${m.id}@${m.channel}:${Array.isArray(m.source_tasks) ? m.source_tasks.length : 0}`).join(" ");
}
function frames(target: string, tasks: readonly Task[] | null | undefined): string {
  if (!tasks?.length) return `${target}: -`;
  return `${target}: ` + tasks.map((t) => `#${t.number} ${t.status}${t.assignee_name ? " @" + t.assignee_name : ""}`).join(", ");
}
function fmt(m: Msg): string {
  return frames(m.channel, m.source_tasks);
}
const msgs: Msg[] = [
  { id: "a", channel: "#general", source_tasks: [{ number: 1, status: "todo" }, { number: 2, status: "done", assignee_name: "ann" }] },
  { id: "b", channel: "dm:bob" },
];
console.log(project(msgs));
for (const m of msgs) console.log(fmt(m));
msgs[0]!.source_tasks!.push({ number: 3, status: "in_review" });
console.log(project(msgs), fmt(msgs[0]!));
