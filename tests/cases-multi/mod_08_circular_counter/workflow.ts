// Approval flow module: defines handlers for each amount tier, registers them at setup, and defers queries to call time to avoid top-level TDZ.
import { handlerCount, lookupHandler, registerHandler } from "./handlers.ts";
import type { ApprovalHandler } from "./handlers.ts";

export const AUTO_LIMIT_CENTS = 80000;
export const FINANCE_LIMIT_CENTS = 300000;
export const WORKFLOW_NAME = "费用报销审批";

function reviewHandler(amountCents: number): string {
  if (amountCents <= AUTO_LIMIT_CENTS) return "主管自动通过";
  if (amountCents <= FINANCE_LIMIT_CENTS) return "主管转财务复核";
  return "主管转财务并上报总监";
}

function financeHandler(amountCents: number): string {
  if (amountCents <= FINANCE_LIMIT_CENTS) return "财务复核通过";
  return "财务提交总监签批";
}

function directorHandler(amountCents: number): string {
  return "总监签批通过";
}

export function setupWorkflow(): string {
  const review: ApprovalHandler = reviewHandler;
  registerHandler("review", review);
  registerHandler("finance", financeHandler);
  registerHandler("director", directorHandler);
  return "已注册 " + handlerCount() + " 个处理器";
}

export function submitForApproval(amountCents: number): string {
  const steps: string[] = [];
  steps.push(lookupHandler("review")(amountCents));
  if (amountCents > AUTO_LIMIT_CENTS) steps.push(lookupHandler("finance")(amountCents));
  if (amountCents > FINANCE_LIMIT_CENTS) steps.push(lookupHandler("director")(amountCents));
  let line = "";
  for (const step of steps) {
    if (line.length > 0) line += " -> ";
    line += step;
  }
  return line;
}

export function urgentApproval(amountCents: number): string {
  return lookupHandler("director")(amountCents) + " 金额=" + amountCents;
}
