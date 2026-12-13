// Test a closure state machine: state handlers share the current state, and each processing completes a transition through the closure.
type StateHandler = (input: number) => string;

interface Machine {
  handle: (input: number) => string;
  state: () => string;
  transitions: () => number;
}

function makeMachine(): Machine {
  let current = "idle";
  let moves = 0;
  const move = (next: string): string => {
    current = next;
    moves++;
    return next;
  };
  const handlers: Record<string, StateHandler> = {
    idle: (input: number): string => (input % 2 === 0 ? move("ready") : "idle"),
    ready: (input: number): string => (input % 5 === 0 ? move("blocked") : move("running")),
    running: (input: number): string => (input > 50 ? move("done") : move("ready")),
    blocked: (input: number): string => (input % 7 === 0 ? move("idle") : "blocked"),
    done: (): string => "done",
  };
  return {
    handle: (input: number): string => {
      const handler = handlers[current];
      return handler(input);
    },
    state: (): string => current,
    transitions: (): number => moves,
  };
}

const machine = makeMachine();
let idleCount = 0;
let readyCount = 0;
let runningCount = 0;
let blockedCount = 0;
let doneCount = 0;
let sumActive = 0;
const events: string[] = [];
for (let i = 1; i <= 40; i++) {
  const input = (i * 9) % 61;
  const result = machine.handle(input);
  if (result === "idle") idleCount++;
  else if (result === "ready") readyCount++;
  else if (result === "running") runningCount++;
  else if (result === "blocked") blockedCount++;
  else doneCount++;
  if (result !== "done") sumActive += input;
  if (i <= 8) events.push(String(input) + "=" + result);
}
console.log("counts", idleCount, readyCount, runningCount, blockedCount, doneCount);
console.log("state", machine.state(), "moves", machine.transitions(), "sum", sumActive);
console.log("events", events.join(","));
console.log("finished", machine.state() === "done" || doneCount > 0);
