// Worker module: dispatches by task name to different handler functions, returns execution results carrying business details, and estimates the workload.
import type { Task, TaskResult } from "./types.ts";
import { labelFor } from "./types.ts";

function compile(payload: number): string {
  return "编译 " + payload + " 个模块，耗时 " + (payload * 3) + " 秒";
}

function test(payload: number): string {
  return "运行 " + payload + " 组用例，通过 " + (payload - (payload % 4)) + " 组";
}

function deploy(payload: number): string {
  return "发布到 " + payload + " 台机器";
}

function backup(payload: number): string {
  return "备份 " + payload + " GB 数据";
}

export function execute(task: Task): TaskResult {
  if (task.name === "compile") {
    return { taskId: task.id, name: task.name, detail: compile(task.payload), ok: true };
  }
  if (task.name === "test") {
    return { taskId: task.id, name: task.name, detail: test(task.payload), ok: true };
  }
  if (task.name === "deploy") {
    return { taskId: task.id, name: task.name, detail: deploy(task.payload), ok: true };
  }
  if (task.name === "backup") {
    return { taskId: task.id, name: task.name, detail: backup(task.payload), ok: true };
  }
  return { taskId: task.id, name: task.name, detail: "未知任务类型", ok: false };
}

export function estimateCost(task: Task): number {
  const base = task.payload * (task.name === "compile" ? 3 : 1);
  return base + (4 - task.priority) * 2;
}

export function describeTask(task: Task): string {
  return task.id + " " + task.name + " 优先级 " + labelFor(task.priority) + " 载荷 " + task.payload;
}
