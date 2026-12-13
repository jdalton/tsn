// State machine executor module: holds the current state, consumes events according to the transition table, and records each step's result into history.
import type { OrderEvent } from "./transitions.ts";
import type { OrderState } from "./states.ts";
import { findTransition } from "./transitions.ts";
import { isFinal, labelOf } from "./states.ts";

export interface StepResult {
  index: number;
  from: OrderState;
  event: OrderEvent;
  to: OrderState;
  ok: boolean;
  note: string;
}

export class OrderMachine {
  state: OrderState;
  steps: StepResult[];

  constructor(initial: OrderState) {
    this.state = initial;
    this.steps = [];
  }

  send(event: OrderEvent): StepResult {
    const index = this.steps.length + 1;
    const rule = findTransition(this.state, event);
    if (rule === null) {
      const rejected: StepResult = {
        index,
        from: this.state,
        event,
        to: this.state,
        ok: false,
        note: "拒绝：状态 " + labelOf(this.state) + " 不接受事件 " + event,
      };
      this.steps.push(rejected);
      return rejected;
    }
    const accepted: StepResult = {
      index,
      from: this.state,
      event,
      to: rule.to,
      ok: true,
      note: rule.note,
    };
    this.state = rule.to;
    this.steps.push(accepted);
    return accepted;
  }

  canSend(event: OrderEvent): boolean {
    return findTransition(this.state, event) !== null;
  }

  finished(): boolean {
    return isFinal(this.state);
  }
}
