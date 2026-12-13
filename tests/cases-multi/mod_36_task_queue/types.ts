// Task type module: defines the task, priority and execution-result types, and provides a mapping from priorities to Chinese labels.
export const Priority = {
  Low: 1,
  Normal: 2,
  High: 3,
  Critical: 4,
} as const;

export type Priority = (typeof Priority)[keyof typeof Priority];

export interface Task {
  id: string;
  name: string;
  priority: Priority;
  payload: number;
}

export interface TaskResult {
  taskId: string;
  name: string;
  detail: string;
  ok: boolean;
}

const PRIORITY_LABEL: Record<Priority, string> = {
  1: "低",
  2: "普通",
  3: "高",
  4: "紧急",
};

export function labelFor(priority: Priority): string {
  return PRIORITY_LABEL[priority];
}

export function isUrgent(task: Task): boolean {
  return task.priority >= Priority.High;
}
