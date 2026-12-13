// An array of dynamic values (untyped wire JSON narrowed by Array.isArray) asserted to an array of objects
interface TaskLike {
  number: number;
  status: string;
  assignee_id?: string | null;
  assignee_name?: string | null;
}
function formatTasks(tasks: readonly TaskLike[] | null | undefined): string {
  if (!tasks?.length) return "(none)";
  return tasks.map((t) => `#${t.number} ${t.status}${t.assignee_id ? " @" + (t.assignee_name ?? "?") : ""}`).join(", ");
}
const rows: Record<string, unknown>[] = JSON.parse(
  '[{"id":"a","source_tasks":[{"number":1,"status":"todo"},{"number":2,"status":"done","assignee_id":"u1","assignee_name":"ann"}]},{"id":"b","source_tasks":"x"},{"id":"c"}]',
);
for (const m of rows) {
  const sourceTasks = Array.isArray(m.source_tasks) ? m.source_tasks as TaskLike[] : null;
  console.log(String(m.id), formatTasks(sourceTasks));
  if (sourceTasks && sourceTasks.length > 0) {
    const first = sourceTasks[0]!;
    console.log(first.number + 1, first.status.toUpperCase(), JSON.stringify(first));
  }
}
const list: unknown[] = JSON.parse('[{"number":7,"status":"in_review"}]');
const typed = list as TaskLike[];
console.log(formatTasks(typed), typed.length, JSON.stringify(typed));
