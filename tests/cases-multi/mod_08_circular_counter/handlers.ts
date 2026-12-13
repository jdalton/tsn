// Approval handler registry module: stores handlers and supports registration/query; the upgrade function calls back into the workflow module (circular import).
import { urgentApproval } from "./workflow.ts";

export type ApprovalHandler = (amountCents: number) => string;

interface HandlerEntry {
  name: string;
  handler: ApprovalHandler;
}

const entries: HandlerEntry[] = [];

function missingHandler(amountCents: number): string {
  return "未注册处理器 金额=" + amountCents;
}

export function registerHandler(name: string, handler: ApprovalHandler): void {
  for (const entry of entries) {
    if (entry.name === name) {
      entry.handler = handler;
      return;
    }
  }
  entries.push({ name, handler });
}

export function lookupHandler(name: string): ApprovalHandler {
  for (const entry of entries) {
    if (entry.name === name) return entry.handler;
  }
  return missingHandler;
}

export function handlerCount(): number {
  return entries.length;
}

export function escalate(amountCents: number, reason: string): string {
  return urgentApproval(amountCents) + " 原因=" + reason;
}
