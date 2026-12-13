// pi's GoalControl in fields and parameters): their values are dynamic values (codegen/barepkg.rs), so fields, optional parameters
// and null checks of them compile; the package's code is never run by tsn (Node does not run it here either: types only).
import type { GoalControl, Session } from "fake-goal-sdk";

class Runner {
  private control: GoalControl | null = null;
  private session: Session | undefined;
  status(): string {
    return `${this.control ? "controlled" : "free"} ${this.session === undefined ? "no-session" : "session"}`;
  }
  attach(c: GoalControl | null): void {
    this.control = c;
  }
}

function describe(c?: GoalControl): string {
  return c === undefined ? "none" : `goal ${c.goalId}`;
}

const r = new Runner();
r.attach(null);
console.log(r.status(), describe());
