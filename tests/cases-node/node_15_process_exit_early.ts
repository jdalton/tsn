// Test process.exit: validate a batch of tasks, exit early with 0 once all pass, and skip the rest of the code.
interface Task {
  id: number;
  cost: number;
}

function validate(tasks: Task[]): number {
  let bad = 0;
  for (const t of tasks) {
    if (t.cost < 0) bad++;
  }
  return bad;
}

const tasks: Task[] = [];
for (let i = 1; i <= 6; i++) tasks.push({ id: i, cost: i * 3 });
const bad = validate(tasks);
console.log("bad tasks " + bad);
process.stdout.write("flushing before exit\n");
if (bad === 0) {
  console.log("all good, leaving");
  process.exit(0);
}
console.log("this line must not appear");
process.exit(1);
