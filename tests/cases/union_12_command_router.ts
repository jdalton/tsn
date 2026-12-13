// Tests command dispatch: use a cmd field to distinguish set/del/incr and modify an in-memory store in order.
interface Slot { key: string; value: number; alive: boolean }

type Command =
  | { cmd: "set"; key: string; value: number }
  | { cmd: "del"; key: string }
  | { cmd: "incr"; key: string; by: number };

const slots: Slot[] = [];
let applied = 0, removed = 0, missingDel = 0, incrTotal = 0;

function findSlot(key: string): Slot | undefined {
  for (const slot of slots) if (slot.key === key) return slot;
  return undefined;
}

function put(key: string, value: number): void {
  const slot = findSlot(key);
  if (slot === undefined) slots.push({ key: key, value: value, alive: true });
  else { slot.value = value; slot.alive = true; }
}

function run(command: Command): boolean {
  switch (command.cmd) {
    case "set":
      put(command.key, command.value);
      return true;
    case "del": {
      const slot = findSlot(command.key);
      if (slot === undefined || !slot.alive) return false;
      slot.alive = false;
      return true;
    }
    case "incr": {
      const slot = findSlot(command.key);
      const base = slot !== undefined && slot.alive ? slot.value : 0;
      const next = base + command.by;
      put(command.key, next);
      incrTotal += next;
      return true;
    }
    default: { const _x: never = command; return _x; }
  }
}

const commands: Command[] = [
  { cmd: "set", key: "users", value: 10 },
  { cmd: "incr", key: "users", by: 5 },
  { cmd: "set", key: "jobs", value: 4 },
  { cmd: "del", key: "missing" },
  { cmd: "incr", key: "jobs", by: 3 },
  { cmd: "set", key: "quota", value: 100 },
  { cmd: "del", key: "jobs" },
  { cmd: "incr", key: "users", by: -2 },
  { cmd: "incr", key: "jobs", by: 4 },
  { cmd: "set", key: "users", value: 20 },
  { cmd: "incr", key: "users", by: 1 },
];

for (const command of commands) {
  const ok = run(command);
  if (ok) applied++;
  if (command.cmd === "del" && !ok) missingDel++;
  if (command.cmd === "del" && ok) removed++;
}
let aliveKeys = 0;
let pairs = "";
for (const slot of slots) {
  if (!slot.alive) continue;
  aliveKeys++;
  const piece = slot.key + "=" + slot.value;
  pairs = pairs.length === 0 ? piece : pairs + "," + piece;
}
const users = findSlot("users");
const jobs = findSlot("jobs");
console.log("commands", commands.length, "applied", applied, "removed", removed, "missingDel", missingDel);
console.log("incrTotal", incrTotal, "keys", aliveKeys);
console.log(pairs);
console.log("users-21", users !== undefined && users.value === 21, "jobs-live", jobs !== undefined && jobs.alive);
