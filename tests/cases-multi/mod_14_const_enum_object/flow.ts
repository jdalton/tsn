// State transition module: switches over the Status union type, computing the next state, label and terminal-state check.
import { Status, STATUS_LABEL } from "./status.ts";

export function nextStatus(status: Status): Status {
  switch (status) {
    case Status.Draft:
      return Status.Paid;
    case Status.Paid:
      return Status.Shipped;
    case Status.Shipped:
      return Status.Delivered;
    case Status.Delivered:
    case Status.Cancelled:
      return status;
    default: {
      const unreachable: never = status;
      return unreachable;
    }
  }
}

export function isTerminal(status: Status): boolean {
  switch (status) {
    case Status.Delivered:
    case Status.Cancelled:
      return true;
    case Status.Draft:
    case Status.Paid:
    case Status.Shipped:
      return false;
    default: {
      const unreachable: never = status;
      return unreachable;
    }
  }
}

export function statusLabel(status: Status): string {
  return STATUS_LABEL[status];
}

export function describeStatus(status: Status): string {
  return statusLabel(status) + (isTerminal(status) ? "(终态)" : "(流转中)");
}
